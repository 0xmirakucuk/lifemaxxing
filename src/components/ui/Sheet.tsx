import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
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
        <View style={[styles.sheet, { backgroundColor: c.bg, paddingBottom: insets.bottom + spacing.lg }]} accessibilityViewIsModal>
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
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  spacer: { flex: 1 },
  sheet: { borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, maxHeight: '90%' },
  grabber: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
});
