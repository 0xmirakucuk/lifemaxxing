import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export function EmptyState({
  icon = 'sparkles-outline',
  title,
  message,
  action,
  onAction,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  action?: string;
  onAction?: () => void;
}) {
  const { c } = useTheme();
  return (
    <View style={[styles.empty, { borderColor: c.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: c.accentSoft }]}>
        <Icon name={icon} size={26} color={c.accent} />
      </View>
      <Txt variant="title" center>
        {title}
      </Txt>
      {message ? (
        <Txt tone="muted" center style={{ marginTop: spacing.xs }}>
          {message}
        </Txt>
      ) : null}
      {action && onAction ? <Button title={action} onPress={onAction} small style={{ marginTop: spacing.lg }} /> : null}
    </View>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.loading} accessibilityLabel={label} accessibilityRole="progressbar">
      <ActivityIndicator color={c.accent} />
      <Txt tone="muted" variant="caption" style={{ marginTop: spacing.sm }}>
        {label}
      </Txt>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={[styles.error, { backgroundColor: c.dangerSoft }]} accessibilityRole="alert">
      <Icon name="alert-circle-outline" color={c.danger} />
      <Txt style={{ flex: 1 }} tone="danger">
        {message}
      </Txt>
      {onRetry ? <Button title="Retry" variant="ghost" small onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    padding: spacing.xxl,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  iconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  loading: { padding: spacing.xxl, alignItems: 'center' },
  error: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md },
});
