import { StyleSheet, View } from 'react-native';
import { useSync } from '../services/sync';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';
import { Icon } from './ui/Icon';
import { Txt } from './ui/Txt';

/** Shown only when it matters: offline with pending changes, or a sync error. */
export function SyncBadge() {
  const { c } = useTheme();
  const phase = useSync((s) => s.phase);
  const pending = useSync((s) => s.pending);
  if (phase === 'offline') {
    return (
      <View style={[styles.badge, { backgroundColor: c.surfaceAlt }]} accessibilityLiveRegion="polite">
        <Icon name="cloud-offline-outline" size={16} color={c.textMuted} />
        <Txt variant="caption" tone="muted">
          Offline{pending ? ` · ${pending} change${pending > 1 ? 's' : ''} saved on this device` : ' · everything is saved on this device'}
        </Txt>
      </View>
    );
  }
  if (phase === 'error') {
    return (
      <View style={[styles.badge, { backgroundColor: c.dangerSoft }]}>
        <Icon name="cloud-outline" size={16} color={c.danger} />
        <Txt variant="caption" tone="danger">
          Sync paused — your changes are safe and will retry.
        </Txt>
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.pill, marginBottom: spacing.md, alignSelf: 'flex-start' },
});
