import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  addDays,
  addMonths,
  endOfMonth,
  formatKey,
  monthLong,
  parts,
  startOfMonth,
  startOfWeek,
  weekdayShort,
  type DateKey,
  type Weekday,
} from '../../domain/dates';
import { haptic } from '../../services/haptics';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';
import { Button, IconButton } from './Button';
import { Icon } from './Icon';
import { Pressy } from './Pressy';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

/** Month grid used by the calendar tab and the date picker. */
export function MonthGrid({
  month,
  selected,
  onSelect,
  weekStart,
  markers,
  today,
  min,
}: {
  month: DateKey; // any day in the month
  selected?: DateKey | null;
  onSelect: (d: DateKey) => void;
  weekStart: Weekday;
  markers?: Record<string, number>;
  today?: DateKey;
  min?: DateKey;
}) {
  const { c } = useTheme();
  const first = startOfMonth(month);
  const gridStart = startOfWeek(first, weekStart);
  const last = endOfMonth(month);
  const days: DateKey[] = [];
  for (let d = gridStart; days.length < 42; d = addDays(d, 1)) {
    days.push(d);
    if (days.length % 7 === 0 && d >= last) break;
  }
  return (
    <View>
      <View style={styles.row}>
        {Array.from({ length: 7 }, (_, i) => (
          <Txt key={i} variant="caption" tone="muted" center style={styles.cell}>
            {weekdayShort((weekStart + i) % 7).slice(0, 2)}
          </Txt>
        ))}
      </View>
      <View style={styles.grid}>
        {days.map((d) => {
          const inMonth = d >= first && d <= last;
          const isSel = d === selected;
          const isToday = d === today;
          const disabled = !!min && d < min;
          const count = markers?.[d] ?? 0;
          return (
            <Pressy
              key={d}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={`${formatKey(d, 'weekday')}${count ? `, ${count} items` : ''}`}
              accessibilityState={{ selected: isSel, disabled }}
              onPress={() => {
                haptic.tap();
                onSelect(d);
              }}
              style={styles.cell}
            >
              <View
                style={[
                  styles.day,
                  isSel && { backgroundColor: c.accent },
                  !isSel && isToday && { borderWidth: 1, borderColor: c.accent },
                ]}
              >
                <Txt
                  variant="bodyMedium"
                  style={{
                    color: isSel ? c.onAccent : inMonth ? c.text : c.textFaint,
                    opacity: disabled ? 0.35 : 1,
                  }}
                >
                  {parts(d).day}
                </Txt>
              </View>
              <View style={[styles.dot, { backgroundColor: count ? c.peach : 'transparent' }]} />
            </Pressy>
          );
        })}
      </View>
    </View>
  );
}

export function MonthNav({ month, onChange }: { month: DateKey; onChange: (m: DateKey) => void }) {
  const p = parts(month);
  return (
    <View style={styles.nav}>
      <IconButton icon="chevron-back" label="Previous month" onPress={() => onChange(addMonths(startOfMonth(month), -1))} size={36} />
      <Txt variant="heading">
        {monthLong(p.month)} {p.year}
      </Txt>
      <IconButton icon="chevron-forward" label="Next month" onPress={() => onChange(addMonths(startOfMonth(month), 1))} size={36} />
    </View>
  );
}

/** Tappable field that opens a month grid in a sheet. */
export function DateField({
  label,
  value,
  onChange,
  weekStart,
  allowClear,
  min,
}: {
  label: string;
  value: DateKey | null;
  onChange: (d: DateKey | null) => void;
  weekStart: Weekday;
  allowClear?: boolean;
  min?: DateKey;
}) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<DateKey>(value ?? min ?? formatToday());
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        {label}
      </Txt>
      <Pressy
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatKey(value, 'long') : 'not set'}`}
        onPress={() => {
          setMonth(value ?? min ?? formatToday());
          setOpen(true);
        }}
        style={[styles.field, { backgroundColor: c.surface, borderColor: c.border }]}
      >
        <Icon name="calendar-outline" size={18} color={c.textMuted} />
        <Txt style={{ flex: 1 }} tone={value ? 'default' : 'faint'}>
          {value ? formatKey(value, 'long') : 'Not set'}
        </Txt>
      </Pressy>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <MonthNav month={month} onChange={setMonth} />
        <MonthGrid
          month={month}
          selected={value}
          weekStart={weekStart}
          min={min}
          onSelect={(d) => {
            onChange(d);
            setOpen(false);
          }}
        />
        {allowClear ? (
          <Button
            title="Clear date"
            variant="ghost"
            onPress={() => {
              onChange(null);
              setOpen(false);
            }}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </Sheet>
    </View>
  );
}

function formatToday(): DateKey {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Hour/minute stepper for HH:MM values. */
export function TimeField({
  label,
  value,
  onChange,
  allowClear,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  allowClear?: boolean;
}) {
  const { c } = useTheme();
  const [h, m] = (value ?? '09:00').split(':').map(Number);
  const set = (hh: number, mm: number) =>
    onChange(`${String((hh + 24) % 24).padStart(2, '0')}:${String((mm + 60) % 60).padStart(2, '0')}`);
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        {label}
      </Txt>
      {value === null ? (
        <Button title="Set a time" variant="secondary" small icon="time-outline" onPress={() => onChange('09:00')} style={{ alignSelf: 'flex-start' }} />
      ) : (
        <View style={[styles.time, { backgroundColor: c.surface, borderColor: c.border }]}>
          <IconButton icon="remove" label="Earlier hour" size={32} onPress={() => set(h - 1, m)} />
          <Txt variant="title" accessibilityLabel={`${label} ${value}`}>
            {String(h).padStart(2, '0')}
          </Txt>
          <IconButton icon="add" label="Later hour" size={32} onPress={() => set(h + 1, m)} />
          <Txt variant="title">:</Txt>
          <IconButton icon="remove" label="Fewer minutes" size={32} onPress={() => set(h, m - 15 < 0 ? 45 : Math.floor((m - 1) / 15) * 15)} />
          <Txt variant="title">{String(m).padStart(2, '0')}</Txt>
          <IconButton icon="add" label="More minutes" size={32} onPress={() => set(h, (Math.floor(m / 15) + 1) * 15)} />
          {allowClear ? <IconButton icon="close" label="Clear time" size={32} tone="clear" onPress={() => onChange(null)} /> : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    minHeight: 50,
  },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.sm,
    alignSelf: 'flex-start',
    flexWrap: 'wrap',
  },
});
