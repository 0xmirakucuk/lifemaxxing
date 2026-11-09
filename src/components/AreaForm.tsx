import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { AreaInput } from '../db/repos/areas';
import { useTheme } from '../theme/ThemeProvider';
import { AREA_COLORS, AREA_ICONS, radii, spacing } from '../theme/tokens';
import { AreaCard } from './AreaCard';
import { COVERS, Illustration } from './Illustration';
import { Button, ErrorState, Field, Icon, Pressy, Txt } from './ui';

export function AreaForm({ initial, submitLabel, onSubmit }: { initial: AreaInput; submitLabel: string; onSubmit: (v: AreaInput) => void }) {
  const { c } = useTheme();
  const [v, setV] = useState<AreaInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const set = (p: Partial<AreaInput>) => setV((s) => ({ ...s, ...p }));
  const submit = () => {
    if (!v.name.trim()) return setError('Give your area a name.');
    if (v.name.trim().length > 40) return setError('Keep the name under 40 characters.');
    try {
      onSubmit({ ...v, name: v.name.trim(), description: v.description?.trim() || null });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    }
  };
  return (
    <View>
      <View style={{ marginBottom: spacing.xl }}>
        <AreaCard area={{ ...v, name: v.name || 'Your Life Area' }} width="100%" height={170} />
      </View>
      <Field label="Name" value={v.name} onChangeText={(t) => set({ name: t })} placeholder="e.g. Creativity" maxLength={40} />
      <Field label="Description (optional)" value={v.description ?? ''} onChangeText={(t) => set({ description: t })} placeholder="What does growth look like here?" />

      <Txt variant="label" tone="muted" style={styles.label}>
        Cover
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }} style={{ marginBottom: spacing.xl }}>
        {COVERS.map((cv) => (
          <Pressy
            key={cv.key}
            accessibilityRole="radio"
            accessibilityState={{ selected: v.cover === cv.key }}
            accessibilityLabel={cv.label}
            onPress={() => set({ cover: cv.key })}
            style={[styles.cover, { borderColor: v.cover === cv.key ? c.accent : 'transparent' }]}
          >
            <Illustration cover={cv.key} tint={v.color} style={{ width: 96, height: 64, borderRadius: radii.sm }} />
          </Pressy>
        ))}
      </ScrollView>

      <Txt variant="label" tone="muted" style={styles.label}>
        Color
      </Txt>
      <View style={[styles.wrap, { marginBottom: spacing.xl }]}>
        {AREA_COLORS.map((col) => (
          <Pressy
            key={col}
            accessibilityRole="radio"
            accessibilityState={{ selected: v.color === col }}
            accessibilityLabel={`Color ${col}`}
            onPress={() => set({ color: col })}
            style={[styles.swatch, { backgroundColor: col, borderColor: v.color === col ? c.text : 'transparent' }]}
          >
            {v.color === col ? <Icon name="checkmark" size={18} color="#17171F" /> : null}
          </Pressy>
        ))}
      </View>

      <Txt variant="label" tone="muted" style={styles.label}>
        Icon
      </Txt>
      <View style={[styles.wrap, { marginBottom: spacing.xl }]}>
        {AREA_ICONS.map((ic) => (
          <Pressy
            key={ic}
            accessibilityRole="radio"
            accessibilityState={{ selected: v.icon === ic }}
            accessibilityLabel={ic.replace(/-outline$/, '').replace(/-/g, ' ')}
            onPress={() => set({ icon: ic })}
            style={[styles.icon, { backgroundColor: v.icon === ic ? c.accentSoft : c.surface, borderColor: v.icon === ic ? c.accent : c.border }]}
          >
            <Icon name={ic} size={20} color={v.icon === ic ? c.accent : c.textMuted} />
          </Pressy>
        ))}
      </View>
      {error ? <ErrorState message={error} /> : null}
      <Button title={submitLabel} onPress={submit} style={{ marginTop: spacing.md }} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.sm },
  cover: { borderWidth: 3, borderRadius: radii.sm + 3 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 46, height: 46, borderRadius: radii.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
