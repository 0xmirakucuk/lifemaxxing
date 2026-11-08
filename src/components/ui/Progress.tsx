import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeProvider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function ProgressBar({ ratio, color, height = 8, track }: { ratio: number; color?: string; height?: number; track?: string }) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const v = useSharedValue(0);
  const clamped = Math.max(0, Math.min(1, ratio || 0));
  useEffect(() => {
    v.value = reduce ? clamped : withTiming(clamped, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [clamped, reduce, v]);
  const style = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ height, borderRadius: height, backgroundColor: track ?? c.surfaceAlt, overflow: 'hidden' }}
    >
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color ?? c.accent }, style]} />
    </View>
  );
}

export function ProgressRing({
  ratio,
  size = 56,
  stroke = 6,
  color,
  track,
  children,
}: {
  ratio: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, ratio || 0));
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = reduce ? clamped : withTiming(clamped, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [clamped, reduce, v]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - v.value) }));
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? c.surfaceAlt} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? c.accent}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          animatedProps={props}
        />
      </Svg>
      {children}
    </View>
  );
}
