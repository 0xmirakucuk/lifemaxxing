import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Screen, ScreenHeader, SectionHeader, TimeField, Txt } from '../../components/ui';
import { getNotificationPrefs, updateNotificationPrefs } from '../../db/repos/profile';
import type { NotificationPrefsRow } from '../../db/types';
import { useData } from '../../hooks/useData';
import { permissionStatus, requestPermission, rescheduleAll } from '../../services/notifications';
import { toast } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function NotificationSettings() {
  const { c } = useTheme();
  const prefs = useData(() => getNotificationPrefs());
  const [perm, setPerm] = useState<string>('undetermined');
  useEffect(() => {
    void permissionStatus().then(setPerm);
  }, []);
  if (!prefs) return null;

  const set = (patch: Partial<NotificationPrefsRow>) => {
    updateNotificationPrefs(patch);
    void rescheduleAll();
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

  return (
    <Screen>
      <ScreenHeader title="Notifications" />
      <Txt tone="muted" style={{ marginBottom: spacing.lg }}>
        Gentle, occasional nudges — never streak guilt. Everything runs locally on your device.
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

      <SectionHeader title="Goals" />
      {sw('Morning plan', prefs.goal_reminders, (v) => set({ goal_reminders: v }), 'One daily nudge to look at your quests, plus reminders you set on individual goals.', off)}
      {prefs.goal_reminders && !off ? <TimeField label="Morning plan time" value={prefs.daily_reminder_time} onChange={(t) => t && set({ daily_reminder_time: t })} /> : null}

      <SectionHeader title="Calendar & focus" />
      {sw('Event reminders', prefs.event_reminders, (v) => set({ event_reminders: v }), 'Uses the reminder you choose on each event.', off)}
      {sw('Focus timer alerts', prefs.timer_alerts, (v) => set({ timer_alerts: v }), 'When a session or break ends.', off)}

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
