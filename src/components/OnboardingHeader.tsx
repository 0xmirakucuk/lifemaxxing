import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { IconButton, Txt } from './ui';

export function OnboardingHeader({ step, total = 4, onSkip, back = true }: { step: number; total?: number; onSkip?: () => void; back?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={styles.row}>
      {back && router.canGoBack() ? <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} /> : <View style={{ width: 40 }} />}
      <View style={styles.dots} accessibilityLabel={`Step ${step} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.dot, { backgroundColor: i < step ? c.accent : c.border, width: i === step - 1 ? 22 : 8 }]} />
        ))}
      </View>
      {onSkip ? (
        <Txt variant="bodyMedium" tone="muted" onPress={onSkip} accessibilityRole="button" style={{ width: 40, textAlign: 'right' }}>
          Skip
        </Txt>
      ) : (
        <View style={{ width: 40 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xl },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
});
