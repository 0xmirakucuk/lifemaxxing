import { router } from 'expo-router';
import { useState } from 'react';
import { useTopBarAdd } from '../../stores/topBar';
import { StyleSheet, View } from 'react-native';
import { OccurrenceRow } from '../../components/OccurrenceRow';
import { Card, EmptyState, IconButton, MonthGrid, MonthNav, Pressy, Screen, Segmented, Txt } from '../../components/ui';
import { listAreas } from '../../db/repos/areas';
import { occurrencesBetween } from '../../db/repos/events';
import { scheduleContext } from '../../db/repos/profile';
import { addDays, endOfMonth, formatKey, parts, startOfMonth, startOfWeek, weekday, weekdayShort } from '../../domain/dates';
import { useData, useToday } from '../../hooks/useData';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';

type View3 = 'day' | 'week' | 'month';

export default function Calendar() {
  const { c } = useTheme();
  const today = useToday();
  const ctx = scheduleContext();
  const [mode, setMode] = useState<View3>('week');
  const [selected, setSelected] = useState(today);
  useTopBarAdd('New event', () => router.push({ pathname: '/event/new', params: { date: selected } }));
  const [month, setMonth] = useState(startOfMonth(today));

  const weekStart = startOfWeek(selected, ctx.weekStart);
  const range =
    mode === 'month'
      ? { from: startOfWeek(startOfMonth(month), ctx.weekStart), to: addDays(endOfMonth(month), 7) }
      : mode === 'week'
        ? { from: weekStart, to: addDays(weekStart, 6) }
        : { from: selected, to: selected };

  const data = useData(() => ({ occ: occurrencesBetween(range.from, range.to), areas: listAreas(true) }), [range.from, range.to]);
  if (!data) return null;
  const color = (areaId: string | null) => data.areas.find((a) => a.id === areaId)?.color;
  const markers: Record<string, number> = {};
  for (const o of data.occ) markers[o.date] = (markers[o.date] ?? 0) + 1;
  const dayItems = data.occ.filter((o) => o.date === selected);

  const shift = (dir: -1 | 1) => {
    if (mode === 'day') setSelected(addDays(selected, dir));
    if (mode === 'week') setSelected(addDays(selected, 7 * dir));
  };

  return (
    <Screen>
      {/* Same top position as Goals' filter: nothing sits above the segmented control. */}
      <Segmented<View3>
        options={[
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setMonth(startOfMonth(selected));
        }}
      />

      <View style={{ marginTop: spacing.lg }}>
        {mode === 'month' ? (
          <Card>
            <MonthNav month={month} onChange={setMonth} />
            <MonthGrid month={month} selected={selected} onSelect={setSelected} weekStart={ctx.weekStart} markers={markers} today={today} />
          </Card>
        ) : (
          <View style={styles.nav}>
            <IconButton icon="chevron-back" label={mode === 'day' ? 'Previous day' : 'Previous week'} size={36} onPress={() => shift(-1)} />
            <Txt variant="heading">
              {mode === 'day' ? formatKey(selected, 'weekday') : `${formatKey(weekStart)} – ${formatKey(addDays(weekStart, 6))}`}
            </Txt>
            <IconButton icon="chevron-forward" label={mode === 'day' ? 'Next day' : 'Next week'} size={36} onPress={() => shift(1)} />
          </View>
        )}
        {mode === 'week' ? (
          <View style={styles.strip}>
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(weekStart, i);
              const on = d === selected;
              return (
                <Pressy
                  key={d}
                  onPress={() => setSelected(d)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${formatKey(d, 'weekday')}, ${markers[d] ?? 0} items`}
                  style={[styles.dayCell, { backgroundColor: on ? c.accent : c.surface, borderColor: d === today && !on ? c.accent : c.border }]}
                >
                  <Txt variant="caption" style={{ color: on ? c.onAccent : c.textMuted }}>
                    {weekdayShort(weekday(d)).slice(0, 2)}
                  </Txt>
                  <Txt variant="heading" style={{ color: on ? c.onAccent : c.text }}>
                    {parts(d).day}
                  </Txt>
                  <View style={[styles.mark, { backgroundColor: markers[d] ? (on ? c.onAccent : c.peach) : 'transparent' }]} />
                </Pressy>
              );
            })}
          </View>
        ) : null}
      </View>

      <View style={styles.dayHead}>
        <Txt variant="title" style={{ flex: 1 }}>
          {selected === today ? 'Today' : formatKey(selected, 'weekday')}
        </Txt>
        {selected !== today ? (
          <Txt
            variant="bodyMedium"
            tone="accent"
            onPress={() => {
              setSelected(today);
              setMonth(startOfMonth(today));
            }}
            accessibilityRole="button"
            accessibilityLabel="Go to today"
            suppressHighlighting
          >
            Today
          </Txt>
        ) : null}
      </View>
      {dayItems.length === 0 ? (
        <EmptyState
          icon="calendar-clear-outline"
          title="Nothing planned"
          message="Schedule an event, a task, or a focus session. Goals are never added automatically — you decide what goes here."
          action="Plan something"
          onAction={() => router.push({ pathname: '/event/new', params: { date: selected } })}
        />
      ) : (
        dayItems.map((o) => <OccurrenceRow key={o.key} o={o} color={color(o.event.area_id)} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xl, marginBottom: spacing.md, minHeight: 32 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  strip: { flexDirection: 'row', gap: 6, marginTop: spacing.md },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radii.md, borderWidth: 1 },
  mark: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
});
