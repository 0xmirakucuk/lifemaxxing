import React, { forwardRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { coralFontFamily, radii, spacing } from '../../theme/tokens';
import { Txt } from './Txt';

interface Props extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
}

export const Field = forwardRef<React.ComponentRef<typeof TextInput>, Props>(function Field({ label, error, hint, style, multiline, ...rest }, ref) {
  const { c, coral } = useTheme();
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={styles.wrap}>
      {label ? (
        <Txt variant="label" tone="muted" style={styles.label}>
          {label}
        </Txt>
      ) : null}
      <TextInput
        ref={ref}
        placeholderTextColor={c.textFaint}
        accessibilityLabel={label ?? rest.placeholder}
        multiline={multiline}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          coral && { fontFamily: coralFontFamily('400') },
          {
            color: c.text,
            backgroundColor: c.surface,
            borderColor: error ? c.danger : focused ? c.accent : c.border,
            minHeight: multiline ? 96 : 50,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Txt variant="caption" tone="danger" style={styles.below} accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt variant="caption" tone="muted" style={styles.below}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  label: { marginBottom: spacing.sm },
  input: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontWeight: '400',
    fontSize: 16,
  },
  below: { marginTop: spacing.xs },
});
