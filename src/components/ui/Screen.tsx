import { goBack } from '../../services/nav';
import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { useTabBarInset } from '../FloatingTabBar';
import { AccentGlow } from '../glass/AccentGlow';
import { useTopBarInset } from '../topBarInset';
import { spacing } from '../../theme/tokens';
import { IconButton } from './Button';
import { Txt } from './Txt';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edgesTop?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  keyboard?: boolean;
  onRefresh?: () => Promise<void> | void;
  bottomInset?: number;
}

export function Screen({ children, scroll = true, padded = true, edgesTop = true, contentStyle, keyboard, onRefresh, bottomInset = 32 }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  // Inside the tab navigator, leave room for the floating tab bar.
  const tabInset = useTabBarInset();
  // Under the shared glass top bar, start content below it.
  const topBarInset = useTopBarInset();
  const [refreshing, setRefreshing] = React.useState(false);
  const pad: ViewStyle = {
    paddingTop: topBarInset || (edgesTop ? insets.top + spacing.sm : 0),
    paddingHorizontal: padded ? spacing.xl : 0,
    paddingBottom: tabInset ? tabInset + bottomInset : insets.bottom + bottomInset,
  };
  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[pad, contentStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            tintColor={c.accent}
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await onRefresh();
              } finally {
                setRefreshing(false);
              }
            }}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
  );
  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <AccentGlow />
      {keyboard ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </View>
  );
}

/** Title row for pushed screens with a back button and optional right action. */
export function ScreenHeader({ title, right, onBack, subtitle }: { title?: string; subtitle?: string; right?: React.ReactNode; onBack?: () => void }) {
  return (
    <View style={styles.header}>
      <IconButton
        icon="chevron-back"
        label="Back"
        onPress={() => (onBack ? onBack() : goBack())}
      />
      <View style={{ flex: 1, marginHorizontal: spacing.md }}>
        {title ? (
          <Txt variant="heading" numberOfLines={1} accessibilityRole="header">
            {title}
          </Txt>
        ) : null}
        {subtitle ? (
          <Txt variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <Txt variant="label" tone="muted" accessibilityRole="header">
        {title}
      </Txt>
      {action && onAction ? (
        <Txt variant="label" tone="accent" onPress={onAction} accessibilityRole="button" suppressHighlighting>
          {action}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg, minHeight: 44 },
  right: { flexDirection: 'row', gap: spacing.sm },
  section: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
});
