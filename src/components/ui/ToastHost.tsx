import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUi } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

export function ToastHost() {
  const t = useUi((s) => s.toast);
  const clear = useUi((s) => s.clearToast);
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!t) return;
    const h = setTimeout(() => clear(t.id), t.kind === 'error' ? 4500 : 2600);
    return () => clearTimeout(h);
  }, [t, clear]);
  if (!t) return null;
  const icon = { success: 'checkmark-circle', error: 'alert-circle', info: 'information-circle', xp: 'sparkles' }[t.kind];
  const color = { success: c.success, error: c.danger, info: c.accent, xp: c.peach }[t.kind];
  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + spacing.sm }]}>
      <Animated.View
        key={t.id}
        entering={FadeInUp.duration(220)}
        exiting={FadeOutUp.duration(180)}
        style={[styles.toast, { backgroundColor: c.surfaceAlt, borderColor: c.border }]}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
      >
        <Icon name={icon} color={color} />
        <Txt variant="bodyMedium" style={{ flexShrink: 1 }}>
          {t.message}
        </Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: spacing.lg, right: spacing.lg, alignItems: 'center', zIndex: 1000 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    maxWidth: 480,
  },
});
