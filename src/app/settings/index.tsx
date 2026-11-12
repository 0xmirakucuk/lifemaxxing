import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Field, Icon, Pressy, Screen, ScreenHeader, Segmented, SectionHeader, Sheet, Txt } from '../../components/ui';
import { getPrefs, updatePrefs } from '../../db/repos/profile';
import type { ThemePref } from '../../db/types';
import type { ThemeStyle } from '../../theme/tokens';
import { deviceTimeZone } from '../../domain/dates';
import { loadDemoData } from '../../features/demo';
import { useData } from '../../hooks/useData';
import { updatePassword, validatePassword } from '../../services/auth';
import { exportData } from '../../services/files';
import { cloudConfigured } from '../../services/supabase';
import { useSession } from '../../stores/session';
import { toast, useUi } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

const ZONES = ['Europe/Rome', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Asia/Istanbul', 'Australia/Sydney', 'UTC'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function validZone(z: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: z });
    return true;
  } catch {
    return false;
  }
}

export default function Settings() {
  const { c } = useTheme();
  const prefs = useData(() => getPrefs());
  const theme = useUi((s) => s.themePref);
  const haptics = useUi((s) => s.hapticsEnabled);
  const setTheme = useSession((s) => s.setTheme);
  const style = useUi((s) => s.themeStyle);
  const setThemeStyle = useSession((s) => s.setThemeStyle);
  const signOut = useSession((s) => s.signOut);
  const deleteAccount = useSession((s) => s.deleteAccount);
  const mode = useSession((s) => s.mode);
  const switchToAccount = useSession((s) => s.switchToAccount);
  const [tzOpen, setTzOpen] = useState(false);
  const [customTz, setCustomTz] = useState('');
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  if (!prefs) return null;

  const doSignOut = async (discard = false) => {
    setBusy('signout');
    try {
      await signOut({ discardUnsynced: discard });
    } catch (e) {
      if (e instanceof Error && e.message === 'UNSYNCED') {
        Alert.alert('Unsynced changes', 'Some changes haven’t reached the cloud yet (you may be offline). Logging out now would remove them from this device.', [
          { text: 'Stay logged in', style: 'cancel' },
          { text: 'Log out anyway', style: 'destructive', onPress: () => void doSignOut(true) },
        ]);
      } else toast(e instanceof Error ? e.message : 'Could not log out', 'error');
    } finally {
      setBusy(null);
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      'Delete your account?',
      mode === 'cloud'
        ? 'This permanently deletes your account and all goals, notes, events and progress from the cloud and this device. Consider exporting first.'
        : 'This permanently deletes all your LifeMaxxing data from this device. Consider exporting first.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: async () => {
            setBusy('delete');
            try {
              await deleteAccount();
            } catch (e) {
              toast(e instanceof Error ? e.message : 'Could not delete account', 'error');
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );

  return (
    <Screen keyboard>
      <ScreenHeader title="Settings" />

      <SectionHeader title="Appearance" />
      <Segmented<ThemeStyle>
        options={[
          { value: 'lavender', label: 'Lavender' },
          { value: 'coral', label: 'Coral' },
        ]}
        value={style}
        onChange={setThemeStyle}
      />
      <View style={{ height: spacing.sm }} />
      <Segmented<ThemePref>
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        value={theme}
        onChange={setTheme}
      />
      <Row label="Haptic feedback">
        <Switch
          value={haptics}
          onValueChange={(v) => {
            useUi.getState().setHaptics(v);
            updatePrefs({ haptics: v });
          }}
          trackColor={{ true: c.accent, false: c.border }}
          accessibilityLabel="Haptic feedback"
        />
      </Row>
      <Txt variant="caption" tone="muted">
        Animations follow your device’s Reduce Motion setting.
      </Txt>

      <SectionHeader title="Time" />
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        Week starts on
      </Txt>
      <ChipRow>
        {[1, 0, 6].map((d) => (
          <Chip key={d} label={WEEKDAYS[d]} selected={prefs.week_start === d} onPress={() => updatePrefs({ week_start: d })} />
        ))}
      </ChipRow>
      <Pressy onPress={() => setTzOpen(true)} style={[styles.link, { borderColor: c.border }]} accessibilityRole="button" accessibilityLabel={`Time zone ${prefs.timezone}`}>
        <Icon name="globe-outline" color={c.accent} />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyMedium">Time zone</Txt>
          <Txt variant="caption" tone="muted">
            {prefs.timezone}
            {prefs.timezone !== deviceTimeZone() ? ` (device: ${deviceTimeZone()})` : ''}
          </Txt>
        </View>
        <Icon name="chevron-forward" size={18} color={c.textFaint} />
      </Pressy>
      <Txt variant="caption" tone="muted">
        Days, weeks and months for your goals are calculated in this time zone.
      </Txt>

      <SectionHeader title="Reminders" />
      <Pressy onPress={() => router.push('/settings/notifications')} style={[styles.link, { borderColor: c.border }]} accessibilityRole="button" accessibilityLabel="Notification settings">
        <Icon name="notifications-outline" color={c.accent} />
        <Txt variant="bodyMedium" style={{ flex: 1 }}>
          Notifications & quiet hours
        </Txt>
        <Icon name="chevron-forward" size={18} color={c.textFaint} />
      </Pressy>

      <SectionHeader title="Your data" />
      <Card alt>
        <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
          <Icon name="lock-closed-outline" color={c.accent} />
          <Txt tone="muted" style={{ flex: 1 }}>
            LifeMaxxing is private by default. There are no public profiles or feeds. {mode === 'cloud' ? 'Cloud data is protected so only your account can read it.' : 'Your data is stored only on this device.'}
          </Txt>
        </View>
      </Card>
      <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
        <Button
          title="Export my data (JSON)"
          icon="download-outline"
          variant="secondary"
          loading={busy === 'export'}
          onPress={async () => {
            setBusy('export');
            try {
              await exportData();
            } catch (e) {
              toast(e instanceof Error ? e.message : 'Export failed', 'error');
            } finally {
              setBusy(null);
            }
          }}
        />
        <Button
          title="Load demo system"
          icon="sparkles-outline"
          variant="secondary"
          onPress={() =>
            Alert.alert('Load demo data?', 'Adds example Life Areas, goals and two weeks of sample progress. Existing data is kept.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Load',
                onPress: () => {
                  loadDemoData();
                  toast('Demo data loaded', 'success');
                },
              },
            ])
          }
        />
      </View>

      <SectionHeader title="Account" />
      <View style={{ gap: spacing.sm }}>
        {mode === 'cloud' ? <Button title="Change password" variant="secondary" icon="key-outline" onPress={() => setPwOpen(true)} /> : null}
        {mode === 'cloud' ? <Button title="Log out" variant="secondary" icon="log-out-outline" loading={busy === 'signout'} onPress={() => void doSignOut()} /> : null}
        <Button title={mode === 'cloud' ? 'Delete account' : 'Delete all data'} variant="danger" icon="trash-outline" loading={busy === 'delete'} onPress={confirmDelete} />
      </View>
      {mode === 'local' && cloudConfigured ? (
        <Card alt style={{ marginTop: spacing.md }}>
          <Txt tone="muted" style={{ marginBottom: spacing.md }}>
            You’re using LifeMaxxing without an account. Create one (or log in) to back up and sync — everything on this device is uploaded after you sign in.
          </Txt>
          <Button title="Create account or log in" icon="cloud-upload-outline" onPress={switchToAccount} />
        </Card>
      ) : null}
      <Txt variant="caption" tone="faint" center style={{ marginTop: spacing.xxl }}>
        LifeMaxxing 0.1.0 · Become who you want to be.
      </Txt>

      <Sheet visible={tzOpen} onClose={() => setTzOpen(false)} title="Time zone">
        <Button
          title={`Use device time zone (${deviceTimeZone()})`}
          variant="secondary"
          onPress={() => {
            updatePrefs({ timezone: deviceTimeZone() });
            setTzOpen(false);
          }}
        />
        <View style={{ marginVertical: spacing.lg }}>
          <ChipRow wrap>
            {ZONES.map((z) => (
              <Chip key={z} label={z} selected={prefs.timezone === z} onPress={() => { updatePrefs({ timezone: z }); setTzOpen(false); }} />
            ))}
          </ChipRow>
        </View>
        <Field label="Other (IANA name)" value={customTz} onChangeText={setCustomTz} placeholder="e.g. Asia/Kolkata" autoCapitalize="none" autoCorrect={false} />
        <Button
          title="Use this time zone"
          onPress={() => {
            const z = customTz.trim();
            if (!validZone(z)) return toast('Unknown time zone', 'error');
            updatePrefs({ timezone: z });
            setTzOpen(false);
          }}
          style={{ marginBottom: spacing.lg }}
        />
      </Sheet>

      <Sheet visible={pwOpen} onClose={() => setPwOpen(false)} title="Change password">
        <Field label="New password" value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" hint="At least 8 characters, with letters and numbers." />
        <Button
          title="Update password"
          loading={busy === 'pw'}
          style={{ marginBottom: spacing.lg }}
          onPress={async () => {
            const err = validatePassword(pw);
            if (err) return toast(err, 'error');
            setBusy('pw');
            try {
              await updatePassword(pw);
              toast('Password updated', 'success');
              setPw('');
              setPwOpen(false);
            } catch (e) {
              toast(e instanceof Error ? e.message : 'Could not update password', 'error');
            } finally {
              setBusy(null);
            }
          }}
        />
      </Sheet>
    </Screen>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Txt variant="bodyMedium">{label}</Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md, marginTop: spacing.sm },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, marginTop: spacing.sm },
});
