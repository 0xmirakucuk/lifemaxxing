import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '../components/Avatar';
import { Button, Card, Field, Icon, Pressy, ProgressBar, Screen, ScreenHeader, Txt } from '../components/ui';
import { getProfile, updateProfile } from '../db/repos/profile';
import { levelInfo } from '../db/repos/xp';
import { formatKey, toDateKey } from '../domain/dates';
import { levelTitle } from '../domain/levels';
import { useData } from '../hooks/useData';
import { pickAvatar } from '../services/files';
import { useSync } from '../services/sync';
import { syncManager } from '../services/sync';
import { useSession } from '../stores/session';
import { toast } from '../stores/ui';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';

export default function Profile() {
  const { c } = useTheme();
  const mode = useSession((s) => s.mode);
  const email = useSession((s) => s.email);
  const sync = useSync();
  const data = useData(() => ({ profile: getProfile(), level: levelInfo() }));
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  if (!data?.profile) return null;
  const { profile, level } = data;

  const links: { icon: string; label: string; href: string }[] = [
    { icon: 'stats-chart-outline', label: 'Analytics', href: '/analytics' },
    { icon: 'trophy-outline', label: 'Achievements & XP', href: '/achievements' },
    { icon: 'albums-outline', label: 'Life Areas', href: '/areas' },
    { icon: 'time-outline', label: 'Focus history', href: '/focus/history' },
    { icon: 'settings-outline', label: 'Settings & privacy', href: '/settings' },
  ];

  return (
    <Screen keyboard>
      <ScreenHeader title="Profile" />
      <View style={styles.top}>
        <Pressy
          onPress={async () => {
            try {
              const uri = await pickAvatar();
              if (uri) updateProfile({ avatar_url: uri });
            } catch {
              toast('Could not open your photos', 'error');
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
        >
          <Avatar uri={profile.avatar_url} name={profile.display_name} size={88} />
          <View style={[styles.cam, { backgroundColor: c.accent }]}>
            <Icon name="camera" size={14} color={c.onAccent} />
          </View>
        </Pressy>
        {editing ? (
          <View style={{ width: '100%', marginTop: spacing.lg }}>
            <Field label="Display name" value={name} onChangeText={setName} autoFocus maxLength={40} />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button title="Cancel" variant="secondary" onPress={() => setEditing(false)} style={{ flex: 1 }} />
              <Button
                title="Save"
                onPress={() => {
                  updateProfile({ display_name: name.trim() || null });
                  setEditing(false);
                  toast('Profile updated', 'success');
                }}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : (
          <>
            <Txt variant="display" style={{ marginTop: spacing.md }} onPress={() => { setName(profile.display_name ?? ''); setEditing(true); }} accessibilityHint="Tap to edit your name">
              {profile.display_name || 'Add your name'}
            </Txt>
            <Txt tone="muted">{mode === 'cloud' ? email : 'Local account · data stays on this device'}</Txt>
            {profile.avatar_url ? <Button title="Remove photo" variant="ghost" small onPress={() => updateProfile({ avatar_url: null })} /> : null}
          </>
        )}
      </View>

      <Card style={{ marginTop: spacing.xl }} onPress={() => router.push('/achievements')} accessibilityLabel={`Level ${level.level}`}>
        <View style={styles.rowBetween}>
          <Txt variant="title">Level {level.level}</Txt>
          <Txt variant="caption" tone="muted">
            {levelTitle(level.level)} · {level.xp} XP
          </Txt>
        </View>
        <View style={{ marginTop: spacing.sm }}>
          <ProgressBar ratio={level.ratio} color={c.peach} />
        </View>
      </Card>

      {mode === 'cloud' ? (
        <Card style={{ marginTop: spacing.md }}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Icon
                name={sync.phase === 'offline' ? 'cloud-offline-outline' : sync.phase === 'error' ? 'alert-circle-outline' : sync.phase === 'syncing' ? 'sync-outline' : 'cloud-done-outline'}
                color={sync.phase === 'error' ? c.danger : c.accent}
              />
              <View>
                <Txt variant="bodyMedium">
                  {sync.phase === 'syncing' ? 'Syncing…' : sync.phase === 'offline' ? 'Offline' : sync.phase === 'error' ? 'Sync issue' : 'Synced'}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {sync.pending ? `${sync.pending} change${sync.pending > 1 ? 's' : ''} waiting` : sync.lastSyncedAt ? `Last synced ${formatKey(toDateKey(sync.lastSyncedAt))} ${new Date(sync.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Not synced yet'}
                </Txt>
              </View>
            </View>
            <Button title="Sync now" small variant="secondary" onPress={() => syncManager.syncNow()} loading={sync.phase === 'syncing'} />
          </View>
          {sync.lastError && sync.phase === 'error' ? (
            <Txt variant="caption" tone="danger" style={{ marginTop: spacing.sm }}>
              {sync.lastError}
            </Txt>
          ) : null}
          {sync.conflicts ? (
            <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
              {sync.conflicts} note conflict{sync.conflicts > 1 ? 's were' : ' was'} kept as “conflict copy” notes so nothing was lost.
            </Txt>
          ) : null}
        </Card>
      ) : null}

      <View style={{ marginTop: spacing.xl }}>
        {links.map((l) => (
          <Pressy key={l.href} onPress={() => router.push(l.href as never)} style={[styles.link, { borderColor: c.border }]} accessibilityRole="button" accessibilityLabel={l.label}>
            <Icon name={l.icon} color={c.accent} />
            <Txt variant="bodyMedium" style={{ flex: 1 }}>
              {l.label}
            </Txt>
            <Icon name="chevron-forward" size={18} color={c.textFaint} />
          </Pressy>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center' },
  cam: { position: 'absolute', right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderRadius: radii.sm },
});
