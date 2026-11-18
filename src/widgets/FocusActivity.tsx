/**
 * Focus timer Live Activity: lock screen banner + Dynamic Island. Design: docs/focus-live-activity.md.
 *
 * The layout function below carries the 'widget' directive: Babel serializes it to a string and
 * the widget extension evaluates it on its own runtime. It must not reference anything outside
 * its body. The imports are for types only at runtime; the components and modifiers are globals
 * in the widget runtime. Keep helpers inside the function.
 */
import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  clipped,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  monospacedDigit,
  multilineTextAlignment,
  opacity,
  padding,
  progressViewStyle,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';
import type { FocusActivityProps } from '../domain/liveActivity';

export const FocusActivity = createLiveActivity<FocusActivityProps>('FocusActivity', (p, env) => {
  'widget';
  // Coral: charcoal ground, cream ink. Lavender: blue-grey ground. The card is always dark so it
  // reads on any wallpaper; the accent follows the in-app theme.
  const ground = p.sparkle ? '#161513' : '#171A20';
  const ink = p.sparkle ? '#F2EFE8' : '#ECEEF2';
  const muted = p.sparkle ? '#F2EFE899' : '#ECEEF299';
  const track = p.sparkle ? '#F2EFE824' : '#ECEEF226';
  const dimmed = !!env.isLuminanceReduced;

  const paused = p.pausedAtMs !== null;
  const done = p.complete || !!env.isStale;
  const isBreak = p.phase === 'break';
  const stopwatch = p.mode === 'stopwatch';
  // Breaks are not focus time, so they never take the accent (DESIGN.md: one accent).
  const tone = dimmed ? muted : isBreak ? ink : p.accent;

  const start = new Date(p.startMs);
  const end = new Date(p.endMs);
  const pauseAt = paused ? new Date(p.pausedAtMs as number) : undefined;
  const span = p.endMs - p.startMs;
  const frozenFraction = paused ? Math.min(1, Math.max(0, ((p.pausedAtMs as number) - p.startMs) / span)) : 0;

  const phaseLabel = done
    ? isBreak
      ? 'Break’s over'
      : 'Focus complete'
    : stopwatch
      ? paused
        ? 'Stopwatch · paused'
        : 'Stopwatch'
      : isBreak
        ? paused
          ? 'Break · paused'
          : 'Break'
        : paused
          ? 'Paused'
          : 'Focus';

  const symbol = done
    ? 'checkmark.circle.fill'
    : paused
      ? 'pause.fill'
      : isBreak
        ? 'cup.and.saucer.fill'
        : p.sparkle
          ? 'sparkle'
          : 'timer';

  const timer = (size: number, weight: 'regular' | 'semibold', color: string, align: 'leading' | 'trailing') => (
    <Text
      timerInterval={{ lower: start, upper: end }}
      countsDown={!stopwatch}
      pauseTime={pauseAt}
      modifiers={[
        font({ size, weight }),
        monospacedDigit(),
        foregroundStyle(color),
        multilineTextAlignment(align),
        opacity(paused ? 0.5 : 1),
      ]}
    />
  );

  // The linear bar fills as time passes. Its built-in time label sits under the bar and is
  // clipped away; the banner shows the time itself, larger.
  const bar = () =>
    paused ? (
      <ProgressView
        value={frozenFraction}
        modifiers={[progressViewStyle('linear'), tint(tone), frame({ height: 6 }), clipped(), opacity(0.5)]}
      />
    ) : (
      <ProgressView
        timerInterval={{ lower: start, upper: end }}
        countsDown={false}
        modifiers={[progressViewStyle('linear'), tint(tone), frame({ height: 6 }), clipped()]}
      />
    );

  const sideNote = () =>
    done ? (
      <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(tone)]}>Save →</Text>
    ) : paused ? (
      <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>tap to resume</Text>
    ) : (
      <HStack spacing={3}>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>{stopwatch ? 'started' : 'ends'}</Text>
        <Text
          date={stopwatch ? start : end}
          dateStyle="time"
          modifiers={[font({ size: 13 }), monospacedDigit(), foregroundStyle(muted)]}
        />
      </HStack>
    );

  const dots = () => (
    <HStack spacing={4}>
      {[0, 1, 2, 3].map((i) => (
        <Image
          key={'dot' + i}
          systemName="circle.fill"
          size={6}
          color={i < Math.min(4, p.completedPomodoros) ? tone : track}
        />
      ))}
    </HStack>
  );

  const header = (
    <HStack spacing={6}>
      <Image systemName={symbol} size={14} color={tone} />
      <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(ink), lineLimit(1)]}>{phaseLabel}</Text>
      {p.goalTitle ? (
        <Text modifiers={[font({ size: 14 }), foregroundStyle(muted), lineLimit(1)]}>{'· ' + p.goalTitle}</Text>
      ) : null}
      <Spacer />
      {!stopwatch && !dimmed ? dots() : null}
    </HStack>
  );

  const doneRow = (
    <HStack spacing={10}>
      <Image systemName="checkmark.circle.fill" size={30} color={tone} />
      <Text modifiers={[font({ size: 22, weight: 'semibold' }), foregroundStyle(ink)]}>
        {isBreak ? 'Ready for another round?' : `${Math.round(span / 60000)} min focused`}
      </Text>
      <Spacer />
      {sideNote()}
    </HStack>
  );

  const banner = (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ horizontal: 16, vertical: 14 }), activityBackgroundTint(ground)]}>
      {header}
      {done ? (
        doneRow
      ) : (
        <HStack alignment="lastTextBaseline">
          {timer(44, 'regular', ink, 'leading')}
          <Spacer />
          {sideNote()}
        </HStack>
      )}
      {!done && !stopwatch && !dimmed ? bar() : null}
    </VStack>
  );

  return {
    banner,
    compactLeading: <Image systemName={symbol} size={16} color={tone} />,
    compactTrailing: done ? (
      <Image systemName="checkmark" size={14} color={tone} />
    ) : (
      // Fixed width so the island does not resize as digits change.
      <VStack modifiers={[frame({ width: 52, alignment: 'trailing' })]}>{timer(15, 'semibold', tone, 'trailing')}</VStack>
    ),
    minimal: <Image systemName={symbol} size={14} color={tone} />,
    expandedLeading: (
      <VStack alignment="leading" spacing={2} modifiers={[padding({ leading: 4 })]}>
        <HStack spacing={6}>
          <Image systemName={symbol} size={14} color={tone} />
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(ink), lineLimit(1)]}>{phaseLabel}</Text>
        </HStack>
        {p.goalTitle ? (
          <Text modifiers={[font({ size: 13 }), foregroundStyle(muted), lineLimit(1)]}>{p.goalTitle}</Text>
        ) : null}
      </VStack>
    ),
    expandedTrailing: done ? (
      <Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(tone), padding({ trailing: 4 })]}>Save</Text>
    ) : (
      <VStack modifiers={[frame({ width: 110, alignment: 'trailing' }), padding({ trailing: 4 })]}>
        {timer(30, 'regular', tone, 'trailing')}
      </VStack>
    ),
    expandedBottom: (
      <VStack alignment="leading" spacing={6} modifiers={[padding({ horizontal: 4, top: 4 })]}>
        {!done && !stopwatch ? bar() : null}
        <HStack>
          {sideNote()}
          <Spacer />
        </HStack>
      </VStack>
    ),
  };
});
