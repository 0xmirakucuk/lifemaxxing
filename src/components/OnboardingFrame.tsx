import { router } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { AccentGlow } from './glass/AccentGlow';
import { Button, Group, Icon, IconButton, Pressy, ProgressBar, Txt, type IconName } from './ui';

export const ONBOARDING_STEPS = 5;

/**
 * One question per screen (Duolingo-style flow, our design language):
 * back · progress · optional skip, a large title, one line of context,
 * and a sticky full-width Continue that stays disabled until there is an answer.
 */
export function OnboardingFrame({
  step,
  title,
  subtitle,
  children,
  cta = 'Continue',
  canContinue = true,
  onContinue,
  secondary,
  pulse,
  back = true,
}: {
  step?: number;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  cta?: string;
  canContinue?: boolean;
  onContinue: () => void;
  secondary?: { label: string; onPress: () => void };
  pulse?: unknown;
  back?: boolean;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <AccentGlow strength={step ? step / ONBOARDING_STEPS : 1} pulse={pulse} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
          {back && router.canGoBack() ? <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} /> : <View style={styles.side} />}
          {step ? (
            <View style={{ flex: 1 }} accessibilityLabel={`Step ${step} of ${ONBOARDING_STEPS}`}>
              <ProgressBar ratio={step / ONBOARDING_STEPS} height={6} />
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <View style={styles.side} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInRight.springify().damping(18)}>
            <Txt variant="hero" accessibilityRole="header">
              {title}
            </Txt>
            {subtitle ? (
              <Txt tone="muted" style={styles.subtitle}>
                {subtitle}
              </Txt>
            ) : null}
            {children}
          </Animated.View>
        </ScrollView>
        <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.lg }]}>
          <Button title={cta} onPress={onContinue} disabled={!canContinue} />
          {secondary ? <Button title={secondary.label} variant="ghost" onPress={secondary.onPress} /> : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Selectable row for onboarding answers; selected = soft accent fill + check. */
export function OptionRow({
  icon,
  label,
  detail,
  selected,
  onPress,
  multi,
}: {
  icon?: IconName;
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
  multi?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressy
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      style={[styles.option, selected && { backgroundColor: c.accentSoft }]}
    >
      {icon ? <Icon name={icon} size={22} color={selected ? c.accent : c.textMuted} /> : null}
      <View style={{ flex: 1 }}>
        <Txt variant="bodyMedium">{label}</Txt>
        {detail ? (
          <Txt variant="caption" tone="muted">
            {detail}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.check, selected ? { backgroundColor: c.accent, borderColor: c.accent } : { borderColor: c.border }, !multi && { borderRadius: 12 }]}>
        {selected ? <Icon name="checkmark" size={16} color={c.onAccent} /> : null}
      </View>
    </Pressy>
  );
}

export { Group as OptionGroup };

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: 44 },
  side: { width: 40 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl },
  subtitle: { marginTop: spacing.sm, marginBottom: spacing.xl },
  bottom: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.xs },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 60 },
  check: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
