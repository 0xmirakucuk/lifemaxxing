import { deviceTimeZone, toDateKey, type Weekday } from '../../domain/dates';
import type { ScheduleContext } from '../../domain/recurrence';
import { getRow, insertRow, updateRow, requireUserId, getCurrentUserId } from '../client';
import type { NotificationPrefsRow, PreferencesRow, ProfileRow } from '../types';

const PLACEHOLDER_TS = '2000-01-01T00:00:00.000Z';

/** Creates the per-user singleton rows if they don't exist yet. */
export function ensureUserRows(userId: string, displayName?: string | null, placeholder = false) {
  // Placeholder defaults (cloud accounts) carry an old timestamp so that any
  // real version from another device wins last-writer-wins resolution.
  const ts = placeholder ? { created_at: PLACEHOLDER_TS, updated_at: PLACEHOLDER_TS } : {};
  if (!getRow('profiles', userId)) {
    insertRow<ProfileRow>('profiles', { id: userId, display_name: displayName ?? null, avatar_url: null, onboarded: false, ...ts });
  }
  if (!getRow('user_preferences', userId)) {
    insertRow<PreferencesRow>('user_preferences', {
      ...ts,
      id: userId,
      theme: 'system',
      week_start: 1,
      timezone: deviceTimeZone(),
      haptics: true,
    });
  }
  if (!getRow('notification_preferences', userId)) {
    insertRow<NotificationPrefsRow>('notification_preferences', {
      ...ts,
      id: userId,
      enabled: false,
      goal_reminders: true,
      daily_reminder_time: '09:00',
      event_reminders: true,
      timer_alerts: true,
      weekly_review: false,
      weekly_review_day: 0,
      weekly_review_time: '18:00',
      quiet_start: '22:00',
      quiet_end: '07:30',
      streak_reminders: true,
      comeback_nudges: true,
      smart_timing: true,
    });
  }
}

export const getProfile = () => getRow<ProfileRow>('profiles', requireUserId());
export const updateProfile = (patch: Partial<ProfileRow>) => updateRow<ProfileRow>('profiles', requireUserId(), patch);

export function getPrefs(): PreferencesRow | null {
  const id = getCurrentUserId();
  return id ? getRow<PreferencesRow>('user_preferences', id) : null;
}
export const updatePrefs = (patch: Partial<PreferencesRow>) =>
  updateRow<PreferencesRow>('user_preferences', requireUserId(), patch);

export const getNotificationPrefs = () => getRow<NotificationPrefsRow>('notification_preferences', requireUserId());
export const updateNotificationPrefs = (patch: Partial<NotificationPrefsRow>) =>
  updateRow<NotificationPrefsRow>('notification_preferences', requireUserId(), patch);

export function scheduleContext(): ScheduleContext {
  const ws = getPrefs()?.week_start ?? 1;
  return { weekStart: (ws >= 0 && ws <= 6 ? ws : 1) as Weekday };
}

export function userTimeZone(): string {
  return getPrefs()?.timezone || deviceTimeZone();
}

export function today(): string {
  return toDateKey(new Date(), userTimeZone());
}
