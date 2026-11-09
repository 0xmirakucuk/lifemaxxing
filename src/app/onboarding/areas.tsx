import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AreaCard } from '../../components/AreaCard';
import { COVERS } from '../../components/Illustration';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { Button, Chip, ChipRow, Field, Icon, Pressy, Screen, Txt } from '../../components/ui';
import { listAreas } from '../../db/repos/areas';
import { createArea } from '../../db/repos/areas';
import { createAreaFromTemplate } from '../../features/demo';
import { AREA_TEMPLATES } from '../../features/templates';
import { useTheme } from '../../theme/ThemeProvider';
import { AREA_COLORS, radii, spacing } from '../../theme/tokens';

interface Custom {
  name: string;
  color: string;
  cover: string;
}

export default function ChooseAreas() {
  const { c } = useTheme();
  const existing = new Set(listAreas(true).map((a) => a.name));
  const [selected, setSelected] = useState<Set<string>>(new Set(AREA_TEMPLATES.filter((t) => existing.has(t.name)).map((t) => t.key)));
  const [customs, setCustoms] = useState<Custom[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const toggle = (key: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  const addCustom = () => {
    const name = draft.trim();
    if (!name) return setError('Name your area first.');
    if (name.length > 40) return setError('Keep it under 40 characters.');
    const i = customs.length;
    setCustoms([...customs, { name, color: AREA_COLORS[(i + 2) % AREA_COLORS.length], cover: COVERS[(i + 6) % COVERS.length].key }]);
    setDraft('');
    setError(null);
  };

  const next = () => {
    for (const t of AREA_TEMPLATES) if (selected.has(t.key) && !existing.has(t.name)) createAreaFromTemplate(t);
    for (const cu of customs) if (!existing.has(cu.name)) createArea({ name: cu.name, color: cu.color, icon: 'sparkles-outline', cover: cu.cover });
    router.push('/onboarding/goals');
  };

  return (
    <Screen keyboard>
      <OnboardingHeader step={1} onSkip={() => router.push('/onboarding/goals')} back={false} />
      <Txt variant="display" accessibilityRole="header">
        Choose your Life Areas
      </Txt>
      <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xl }}>
        Pick the parts of life you want to grow. You can rename, add or remove areas anytime.
      </Txt>
      <View style={styles.grid}>
        {AREA_TEMPLATES.map((t) => {
          const on = selected.has(t.key);
          return (
            <Pressy
              key={t.key}
              onPress={() => toggle(t.key)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t.name}
              style={[styles.tile, { borderColor: on ? c.accent : 'transparent' }]}
            >
              <AreaCard area={t} width="100%" height={118} />
              <View style={[styles.check, { backgroundColor: on ? c.accent : 'rgba(16,16,22,0.45)' }]}>
                <Icon name={on ? 'checkmark' : 'add'} size={16} color={on ? c.onAccent : '#ECEEF2'} />
              </View>
            </Pressy>
          );
        })}
      </View>
      <Txt variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.md }}>
        Create your own
      </Txt>
      {customs.length ? (
        <ChipRow wrap>
          {customs.map((cu, i) => (
            <Chip key={i} label={cu.name} selected color={cu.color} icon="close" onPress={() => setCustoms(customs.filter((_, j) => j !== i))} />
          ))}
        </ChipRow>
      ) : null}
      <View style={[styles.addRow, customs.length ? { marginTop: spacing.md } : null]}>
        <View style={{ flex: 1 }}>
          <Field placeholder="e.g. Creativity, Finances, Faith…" value={draft} onChangeText={setDraft} onSubmitEditing={addCustom} error={error} returnKeyType="done" />
        </View>
        <Button title="Add" small variant="secondary" onPress={addCustom} style={{ marginTop: 6 }} />
      </View>
      <Button title="Continue" onPress={next} disabled={selected.size === 0 && customs.length === 0} style={{ marginTop: spacing.lg }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  tile: { width: '48.5%', borderRadius: radii.lg + 3, borderWidth: 3, padding: 0 },
  check: { position: 'absolute', top: 10, right: 10, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
});
