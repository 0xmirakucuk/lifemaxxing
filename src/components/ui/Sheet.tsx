import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { GlassSurface } from '../glass/GlassSurface';
import { radii, spacing } from '../../theme/tokens';
import { IconButton } from './Button';
import { Txt } from './Txt';

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  scroll?: boolean;
}

/** Bottom sheet built on Modal; keyboard-aware and safe-area aware. */
export function Sheet({ visible, onClose, title, children, scroll = true }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.spacer} pointerEvents="box-none" />
        {/* Floating glass sheet, inset from the screen edges (DESIGN.md §8.3). */}
        <GlassSurface radius={radii.xl} style={[styles.sheet, { marginBottom: Math.max(insets.bottom, spacing.sm), paddingBottom: spacing.lg }]} accessibilityViewIsModal>
          <View style={[styles.grabber, { backgroundColor: c.border }]} />
          <View style={styles.head}>
            <Txt variant="title" style={{ flex: 1 }} accessibilityRole="header">
              {title}
            </Txt>
            <IconButton icon="close" label="Close" onPress={onClose} size={36} />
          </View>
          {scroll ? (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.xl }} showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
          ) : (
            <View style={{ paddingHorizontal: spacing.xl }}>{children}</View>
          )}
        </GlassSurface>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  spacer: { flex: 1 },
  sheet: { marginHorizontal: spacing.sm, maxHeight: '90%' },
  grabber: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
});
