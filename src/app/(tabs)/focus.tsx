import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarInset } from '../../components/FloatingTabBar';
import { Sparkle } from '../../components/CoralStack';
import { Illustration } from '../../components/Illustration';
import { Button, Chip, ChipRow, Field, IconButton, ProgressRing, Segmented, Sheet, Txt } from '../../components/ui';
import { kvGet, kvSet } from '../../db/client';
import { getEvent } from '../../db/repos/events';
import { saveFocusSession } from '../../db/repos/focus';
import { currentRule, getGoalFull, listAllRules, listGoals } from '../../db/repos/goals';
import { formatAmount } from '../../domain/progress';
import { MIN_QUALIFYING_FOCUS_SECONDS } from '../../domain/xp';
import { useData } from '../../hooks/useData';
import { haptic } from '../../services/haptics';
import { cancelTimerAlert, permissionStatus, requestPermission, scheduleTimerAlert } from '../../services/notifications';
import { breakElapsedMs, focusElapsedMs, remainingMs, useTimer, type TimerMode } from '../../stores/timer';
import { toast } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';

function fmt(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export default function Focus() {
  const { c, coral, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  // Coral Stack: a faint coral-tinted ground with the sparkle as a watermark, ink controls,
  // and Start as the only coral fill. Lavender keeps the dark aurora scene.
  const lightTone = coral ? 'default' : 'light';
  const ghost = coral ? 'outline' : 'glass';
  const ringTrack = coral ? (scheme === 'dark' ? 'rgba(242,239,232,0.14)' : 'rgba(20,19,17,0.12)') : 'rgba(236,238,242,0.15)';
  const tabInset = useTabBarInset();
  const { height: winH, width: winW } = useWindowDimensions();
  const ringSize = Math.round(Math.min(260, winW - 80, winH * 0.32));
  const params = useLocalSearchParams<{ goalId?: string; eventId?: string; minutes?: string }>();
  const t = useTimer();
  const [now, setNow] = useState(Date.now());
  const [saving, setSaving] = useState<{ seconds: number; endedAt: string } | null>(null);
  const [saveMinutes, setSaveMinutes] = useState('');
  const [note, setNote] = useState('');
  const completing = useRef(false);

  const goals = useData(() => {
    const rules = listAllRules();
    return listGoals().filter((g) => {
      if (g.type === 'binary') return true;
      if (g.type !== 'quantitative') return false;
      const r = rules.filter((x) => x.goal_id === g.id).pop();
      return r && ['minutes', 'hours'].includes(r.unit.toLowerCase());
    });
  });

  // Apply deep-link params (from a goal or a scheduled focus session) when idle.
  useEffect(() => {
    if (useTimer.getState().phase !== 'idle') return;
    const patch: Parameters<typeof t.configure>[0] = {};
    if (params.goalId !== undefined) patch.goalId = params.goalId || null;
    if (params.eventId !== undefined) patch.eventId = params.eventId || null;
    const mins = Number(params.minutes);
    if (mins > 0) patch.settings = { focusMinutes: Math.min(180, Math.round(mins)) };
    if (Object.keys(patch).length) t.configure(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.goalId, params.eventId, params.minutes]);

  // Display refresh only; time is computed from stored timestamps.
  useEffect(() => {
    if (!t.running) return;
    const h = setInterval(() => setNow(Date.now()), 250);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setNow(Date.now()));
    return () => {
      clearInterval(h);
      sub.remove();
    };
  }, [t.running]);

  const remaining = remainingMs(t, now);

  // Phase completion (also catches up after returning from background).
  useEffect(() => {
    if (t.mode !== 'pomodoro' || !t.running || remaining === null || remaining > 0 || completing.current) return;
    completing.current = true;
    if (t.phase === 'focus') {
      const planned = t.settings.focusMinutes * 60;
      const elapsedMs = t.stopFocus();
      haptic.success();
      openSave(Math.min(planned, Math.round(elapsedMs / 1000)));
    } else if (t.phase === 'break') {
      t.endBreak();
      haptic.light();
      toast('Break’s over — ready when you are', 'info');
    }
    setTimeout(() => (completing.current = false), 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, t.phase, t.running, t.mode]);

  const goal = t.goalId ? getGoalFull(t.goalId) : null;
  const event = t.eventId ? getEvent(t.eventId) : null;

  const scheduleAlert = (phase: 'focus' | 'break', ms: number | null) => {
    if (ms === null || ms <= 0) return;
    void scheduleTimerAlert(
      new Date(Date.now() + ms),
      phase === 'focus' ? 'Focus session complete' : 'Break finished',
      phase === 'focus' ? 'Nice work. Save your session and take a breather.' : 'Ready for another round?',
    );
  };

  const askNotificationsOnce = async () => {
    if (kvGet('asked_timer_notif')) return;
    kvSet('asked_timer_notif', '1');
    if ((await permissionStatus()) !== 'undetermined') return;
    Alert.alert('Get a heads-up?', 'We can notify you when a session ends, even if the app is in the background.', [
      { text: 'No thanks', style: 'cancel' },
      { text: 'Notify me', onPress: () => void requestPermission().then((ok) => ok && scheduleAlert('focus', remainingMs(useTimer.getState()))) },
    ]);
  };

  const start = () => {
    haptic.light();
    t.start();
    if (t.mode === 'pomodoro') {
      scheduleAlert('focus', t.settings.focusMinutes * 60_000);
      void askNotificationsOnce();
    }
  };
  const pause = () => {
    t.pause();
    void cancelTimerAlert();
  };
  const resume = () => {
    t.resume();
    const s = useTimer.getState();
    if (s.mode === 'pomodoro') scheduleAlert(s.phase === 'break' ? 'break' : 'focus', remainingMs(s));
  };
  const openSave = (seconds: number) => {
    setSaving({ seconds, endedAt: new Date().toISOString() });
    setSaveMinutes(String(Math.max(1, Math.round(seconds / 60))));
    setNote('');
  };
  const finish = () => {
    void cancelTimerAlert();
    const ms = t.stopFocus();
    const planned = t.mode === 'pomodoro' ? t.settings.focusMinutes * 60 : Infinity;
    openSave(Math.min(planned, Math.round(ms / 1000)));
  };
  const discard = () =>
    Alert.alert('Discard this session?', 'The time won’t be saved.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          void cancelTimerAlert();
          setSaving(null);
          t.reset();
        },
      },
    ]);

  const save = () => {
    if (!saving) return;
    const minutes = Number(saveMinutes.replace(',', '.'));
    if (!Number.isFinite(minutes) || minutes <= 0) return toast('Enter the minutes you focused', 'info');
    // Never save more than was actually measured.
    const seconds = Math.min(saving.seconds, Math.round(minutes * 60));
    const s = useTimer.getState();
    const { logged } = saveFocusSession({
      mode: s.mode,
      startedAt: s.sessionStartedAt ?? new Date(Date.now() - seconds * 1000).toISOString(),
      endedAt: saving.endedAt,
      focusSeconds: seconds,
      plannedSeconds: s.mode === 'pomodoro' ? s.settings.focusMinutes * 60 : null,
      goalId: s.goalId,
      eventId: s.eventId,
      note,
    });
    haptic.success();
    const unit = goal ? currentRule(goal.rules)?.unit ?? '' : '';
    toast(
      logged !== null && goal
        ? `Saved · ${goal.goal.type === 'binary' ? 'marked done' : `+${formatAmount(logged, unit)}`} to ${goal.goal.title}`
        : seconds >= MIN_QUALIFYING_FOCUS_SECONDS
          ? 'Session saved · +10 XP'
          : 'Session saved',
      logged !== null || seconds >= MIN_QUALIFYING_FOCUS_SECONDS ? 'xp' : 'success',
    );
    setSaving(null);
    if (s.mode === 'pomodoro') {
      Alert.alert('Take a break?', `${s.settings.breakMinutes} minutes to rest. Breaks never count as focus time.`, [
        { text: 'Skip', style: 'cancel', onPress: () => useTimer.getState().endBreak() },
        {
          text: 'Start break',
          onPress: () => {
            useTimer.getState().startBreak();
            scheduleAlert('break', s.settings.breakMinutes * 60_000);
          },
        },
      ]);
    } else {
      t.reset();
    }
  };

  const idle = t.phase === 'idle';
  const isBreak = t.phase === 'break';
  const elapsed = isBreak ? breakElapsedMs(t, now) : focusElapsedMs(t, now);
  const total = t.mode === 'pomodoro' ? (isBreak ? t.settings.breakMinutes : t.settings.focusMinutes) * 60_000 : 0;
  const display = t.mode === 'pomodoro' ? (idle ? t.settings.focusMinutes * 60_000 : (remaining ?? 0)) : elapsed;
  const ratio = t.mode === 'pomodoro' ? (idle ? 0 : Math.min(1, elapsed / total)) : (elapsed % 3_600_000) / 3_600_000;
  const stepper = (key: 'focusMinutes' | 'breakMinutes', delta: number, min: number, max: number) =>
    t.configure({ settings: { [key]: Math.max(min, Math.min(max, t.settings[key] + delta)) } });

  return (
    <View style={{ flex: 1, backgroundColor: c.focusBg }}>
      {coral ? null : <Illustration cover={isBreak ? 'forest' : 'aurora'} style={StyleSheet.absoluteFill} dim />}
      <View style={{ flex: 1, paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.xl }}>
        <View style={styles.top}>
          <IconButton icon="time-outline" label="Session history" tone={ghost} onPress={() => router.push('/focus/history')} />
        </View>
        <View pointerEvents={idle ? 'auto' : 'none'} style={{ opacity: idle ? 1 : 0.5, marginTop: spacing.md }}>
          <Segmented<TimerMode>
            options={[
              { value: 'pomodoro', label: 'Pomodoro' },
              { value: 'stopwatch', label: 'Stopwatch' },
            ]}
            value={t.mode}
            onChange={(m) => t.configure({ mode: m })}
          />
        </View>

        <View style={styles.center}>
          {coral ? <Sparkle size={Math.min(winW * 1.35, 620)} color={c.focusMark} style={styles.mark} /> : null}
          <ProgressRing
            ratio={ratio}
            size={ringSize}
            stroke={coral ? 4 : 8}
            color={coral ? (isBreak ? c.textMuted : c.text) : isBreak ? '#9AA1AC' : '#A78BFA'}
            track={ringTrack}
          >
            <Txt variant="label" tone={lightTone} style={{ opacity: 0.8 }}>
              {isBreak ? 'Break' : idle ? (t.mode === 'pomodoro' ? 'Ready' : 'Stopwatch') : t.running ? 'Focusing' : 'Paused'}
            </Txt>
            <Txt
              tone={lightTone}
              style={{ fontWeight: coral ? '400' : '700', fontSize: ringSize * (coral ? 0.27 : 0.22), lineHeight: ringSize * (coral ? 0.31 : 0.26), letterSpacing: coral ? -2 : 0, fontVariant: ['tabular-nums'] }}
              accessibilityLabel={`${t.mode === 'pomodoro' ? 'Remaining' : 'Elapsed'} ${fmt(display)}`}
              accessibilityLiveRegion="none"
              maxFontSizeMultiplier={1.2}
            >
              {fmt(display)}
            </Txt>
            {t.completedPomodoros > 0 ? (
              <Txt variant="caption" tone={lightTone} style={{ opacity: 0.8 }}>
                {t.completedPomodoros} round{t.completedPomodoros > 1 ? 's' : ''} completed
              </Txt>
            ) : null}
          </ProgressRing>
        </View>

        {idle && t.mode === 'pomodoro' ? (
          <View style={styles.settings}>
            <SettingStepper label="Focus" value={`${t.settings.focusMinutes} min`} onMinus={() => stepper('focusMinutes', -5, 5, 180)} onPlus={() => stepper('focusMinutes', 5, 5, 180)} />
            <SettingStepper label="Break" value={`${t.settings.breakMinutes} min`} onMinus={() => stepper('breakMinutes', -1, 1, 60)} onPlus={() => stepper('breakMinutes', 1, 1, 60)} />
          </View>
        ) : null}

        {idle && goals?.length ? (
          <View style={{ marginBottom: spacing.lg }}>
            <Txt variant="label" tone={lightTone} style={{ opacity: 0.8, marginBottom: spacing.sm }}>
              Count toward
            </Txt>
            <ChipRow>
              <Chip label="No goal" selected={!t.goalId} onPress={() => t.configure({ goalId: null })} />
              {goals.map((g) => (
                <Chip key={g.id} label={g.title} selected={t.goalId === g.id} onPress={() => t.configure({ goalId: g.id })} />
              ))}
            </ChipRow>
          </View>
        ) : !idle && (goal || event) ? (
          <Txt tone={lightTone} center style={{ opacity: 0.85, marginBottom: spacing.lg }}>
            {event ? event.title : ''}
            {event && goal ? ' · ' : ''}
            {goal ? `→ ${goal.goal.title}` : ''}
          </Txt>
        ) : null}

        <View style={[styles.controls, { paddingBottom: tabInset + spacing.sm }]}>
          {idle ? <Button title={t.mode === 'pomodoro' ? 'Start focus' : 'Start stopwatch'} icon="play" variant="peach" onPress={start} style={{ flex: 1 }} /> : null}
          {!idle && !isBreak ? (
            <>
              {t.running ? (
                <Button title="Pause" icon="pause" variant={coral ? 'outline' : 'secondary'} onPress={pause} style={coral ? { flex: 1 } : styles.glassBtn} />
              ) : (
                <Button title="Resume" icon="play" variant="peach" onPress={resume} style={{ flex: 1 }} />
              )}
              <Button title="Finish" icon="checkmark" onPress={finish} style={{ flex: 1 }} />
              <IconButton icon="trash-outline" label="Discard session" tone={ghost} size={50} onPress={discard} />
            </>
          ) : null}
          {isBreak ? (
            <>
              {t.running ? (
                <Button title="Pause break" icon="pause" variant={coral ? 'outline' : 'secondary'} onPress={pause} style={coral ? { flex: 1 } : styles.glassBtn} />
              ) : (
                <Button title="Resume break" icon="play" variant={coral ? 'outline' : 'secondary'} onPress={resume} style={coral ? { flex: 1 } : styles.glassBtn} />
              )}
              <Button
                title="Skip break"
                icon="play-skip-forward"
                onPress={() => {
                  void cancelTimerAlert();
                  t.endBreak();
                }}
                style={{ flex: 1 }}
              />
            </>
          ) : null}
        </View>
      </View>

      <Sheet visible={!!saving} onClose={() => setSaving(null)} title="Save session">
        <Txt tone="muted" style={{ marginBottom: spacing.lg }}>
          You focused for {fmt((saving?.seconds ?? 0) * 1000)}. Adjust down if you got pulled away.
        </Txt>
        <Field label="Minutes focused" value={saveMinutes} onChangeText={setSaveMinutes} keyboardType="decimal-pad" />
        {goal ? (
          <Txt variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
            Will be recorded once on “{goal.goal.title}” as timer progress.
          </Txt>
        ) : null}
        <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="What did you work on?" />
        <Button title="Save session" onPress={save} />
        <Button title="Discard" variant="ghost" onPress={discard} style={{ marginVertical: spacing.md }} />
      </Sheet>
    </View>
  );
}

function SettingStepper({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  const { coral } = useTheme();
  const lightTone = coral ? 'default' : 'light';
  const ghost = coral ? 'outline' : 'glass';
  return (
    <View style={styles.stepper}>
      <Txt variant="label" tone={lightTone} style={{ opacity: 0.8 }}>
        {label}
      </Txt>
      <View style={styles.stepRow}>
        <IconButton icon="remove" label={`Decrease ${label}`} tone={ghost} size={34} onPress={onMinus} />
        <Txt variant="heading" tone={lightTone} style={{ minWidth: 64, textAlign: 'center' }}>
          {value}
        </Txt>
        <IconButton icon="add" label={`Increase ${label}`} tone={ghost} size={34} onPress={onPlus} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  mark: { position: 'absolute' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  settings: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: spacing.lg },
  stepper: { alignItems: 'center', gap: spacing.xs },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  controls: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  glassBtn: { flex: 1, backgroundColor: 'rgba(236,238,242,0.14)', borderRadius: radii.pill },
});
