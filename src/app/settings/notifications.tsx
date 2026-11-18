import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Screen, ScreenHeader, SectionHeader, TimeField, Txt } from '../../components/ui';
import { getNotificationPrefs, updateNotificationPrefs } from '../../db/repos/profile';
import type { NotificationPrefsRow } from '../../db/types';
import { useData } from '../../hooks/useData';
import { syncLiveActivityNow } from '../../hooks/useLiveActivitySync';
import { liveActivitySupported } from '../../services/liveActivity';
import { isLiveActivityEnabled, setLiveActivityEnabled } from '../../services/liveActivitySettings';
import { permissionStatus, requestPermission, rescheduleAll } from '../../services/notifications';
import { toast } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function NotificationSettings() {
  const { c } = useTheme();
  const prefs = useData(() => getNotificationPrefs());
  const [perm, setPerm] = useState<string>('undetermined');
  const [liveActivity, setLiveActivity] = useState(isLiveActivityEnabled);
  useEffect(() => {
    void permissionStatus().then(setPerm);
  }, []);
  if (!prefs) return null;

  const set = (patch: Partial<NotificationPrefsRow>) => {
    updateNotificationPrefs(patch);
    void rescheduleAll();
  };

  const toggleLiveActivity = (on: boolean) => {
    setLiveActivityEnabled(on);
    setLiveActivity(on);
    syncLiveActivityNow();
  };

  const toggleMaster = async (on: boolean) => {
    if (on) {
      const ok = await requestPermission();
      setPerm(ok ? 'granted' : await permissionStatus());
      if (!ok) {
        toast('Notifications are turned off for LifeMaxxing in system settings', 'info');
        return;
      }
    }
    set({ enabled: on });
  };

  const sw = (label: string, value: boolean, onChange: (v: boolean) => void, hint?: string, disabled?: boolean) => (
    <View style={[styles.row, disabled && { opacity: 0.5 }]}>
      <View style={{ flex: 1, marginRight: spacing.md }}>
        <Txt variant="bodyMedium">{label}</Txt>
        {hint ? (
          <Txt variant="caption" tone="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: c.accent, false: c.border }} accessibilityLabel={label} />
    </View>
  );

  const off = !prefs.enabled;
  const smart = prefs.smart_timing !== false;
  const streak = prefs.streak_reminders !== false;
  const comeback = prefs.comeback_nudges !== false;

  return (
    <Screen>
      <ScreenHeader title="Notifications" />
      <Txt tone="muted" style={{ marginBottom: spacing.lg }}>
        Supportive nudges, never guilt. Everything runs locally on your device.
      </Txt>
      {perm === 'unavailable' ? (
        <Card alt style={{ marginBottom: spacing.lg }}>
          <Txt tone="muted">Notifications aren’t available in this environment.</Txt>
        </Card>
      ) : null}
      {perm === 'denied' ? (
        <Card alt style={{ marginBottom: spacing.lg }}>
          <Txt tone="muted" style={{ marginBottom: spacing.sm }}>
            Notifications are blocked in your device settings.
          </Txt>
          <Button title="Open settings" small variant="secondary" onPress={() => Linking.openSettings()} />
        </Card>
      ) : null}
      {sw('Allow reminders', prefs.enabled, (v) => void toggleMaster(v))}

      <SectionHeader title="Daily nudges" />
      <Txt variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
        At most two a day. Reminders you set on individual goals always come on their own.
      </Txt>
      {sw('Daily reminder', prefs.goal_reminders, (v) => set({ goal_reminders: v }), 'A friendly look at today’s quests.', off)}
      {prefs.goal_reminders && !off
        ? sw('Pick the time for me', smart, (v) => set({ smart_timing: v }), 'Learns when you usually check in and reminds you a little before.', off)
        : null}
      {prefs.goal_reminders && !off ? (
        <TimeField label={smart ? 'Until there is enough history' : 'Reminder time'} value={prefs.daily_reminder_time} onChange={(t) => t && set({ daily_reminder_time: t })} />
      ) : null}
      {sw('Streak reminder', streak, (v) => set({ streak_reminders: v }), 'One evening nudge at 20:30, only on days with no progress yet.', off)}
      {sw('Come-back nudges', comeback, (v) => set({ comeback_nudges: v }), 'If you’re away for a few days: one note on day 3 and one on day 7, then silence.', off)}

      <SectionHeader title="Calendar & focus" />
      {sw('Event reminders', prefs.event_reminders, (v) => set({ event_reminders: v }), 'Uses the reminder you choose on each event.', off)}
      {sw('Focus timer alerts', prefs.timer_alerts, (v) => set({ timer_alerts: v }), 'When a session or break ends.', off)}
      {liveActivitySupported
        ? sw('Show on Lock Screen', liveActivity, toggleLiveActivity, 'A running focus timer on the Lock Screen and in the Dynamic Island.')
        : null}

      <SectionHeader title="Weekly review" />
      {sw('Weekly reflection', prefs.weekly_review, (v) => set({ weekly_review: v }), 'A calm prompt to reflect on your week.', off)}
      {prefs.weekly_review && !off ? (
        <>
          <ChipRow>
            {DAYS.map((d, i) => (
              <Chip key={d} label={d} selected={prefs.weekly_review_day === i} onPress={() => set({ weekly_review_day: i })} />
            ))}
          </ChipRow>
          <View style={{ height: spacing.md }} />
          <TimeField label="Time" value={prefs.weekly_review_time} onChange={(t) => t && set({ weekly_review_time: t })} />
        </>
      ) : null}

      <SectionHeader title="Quiet hours" />
      <Txt variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
        Reminders that would land in quiet hours are moved to when quiet hours end (event reminders are skipped).
      </Txt>
      <TimeField label="Quiet from" value={prefs.quiet_start} onChange={(t) => set({ quiet_start: t })} allowClear />
      <TimeField label="Quiet until" value={prefs.quiet_end} onChange={(t) => set({ quiet_end: t })} allowClear />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
});
