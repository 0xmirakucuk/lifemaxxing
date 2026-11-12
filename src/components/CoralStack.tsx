import React, { useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';

/**
 * Coral Stack primitives (docs/coral-stack.md).
 *
 * `CardStack` lays cards out like a pile of paper: each card's rounded top overlaps
 * the card above by its own radius, so there are no gaps and no shadows.
 */
export const STACK_RADIUS = 32;
const PAD = 18;

export function CardStack({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={style}>
      {items.map((child, i) =>
        React.isValidElement<StackCardProps>(child) ? React.cloneElement(child, { first: i === 0, last: i === items.length - 1 }) : child,
      )}
    </View>
  );
}

interface StackCardProps {
  children: React.ReactNode;
  tint?: string;
  /** Content brings its own padding (e.g. a pressable row). */
  flush?: boolean;
  first?: boolean;
  last?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function StackCard({ children, tint, flush, first, last, style }: StackCardProps) {
  const { c } = useTheme();
  const inner = flush ? spacing.xs : PAD;
  return (
    <View
      style={[
        {
          backgroundColor: tint ?? c.surface,
          borderTopLeftRadius: STACK_RADIUS,
          borderTopRightRadius: STACK_RADIUS,
          borderBottomLeftRadius: last ? STACK_RADIUS : 0,
          borderBottomRightRadius: last ? STACK_RADIUS : 0,
          borderCurve: 'continuous',
          marginTop: first ? 0 : -STACK_RADIUS,
          paddingTop: flush ? spacing.sm : PAD,
          paddingHorizontal: inner,
          paddingBottom: (flush ? spacing.sm : PAD) + (last ? 0 : STACK_RADIUS),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Four-point sparkle from the Coral Stack splash; also the Focus watermark. */
export function Sparkle({ size, color, style }: { size: number; color: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={style} pointerEvents="none">
      <Path d="M50 0 C53 38 62 47 100 50 C62 53 53 62 50 100 C47 62 38 53 0 50 C38 47 47 38 50 0Z" fill={color} />
    </Svg>
  );
}

/**
 * Rounded step curve of daily completion (0–1) up to `upTo`, with a faint fill and a
 * marker on the last point. Days after `upTo` are left empty instead of drawn as zero.
 */
export function WeekCurve({ values, upTo, height = 76 }: { values: number[]; upTo: number; height?: number }) {
  const { c, scheme } = useTheme();
  const [w, setW] = useState(0);
  const stroke = scheme === 'dark' ? '#8FD36A' : '#6DB548';
  const n = values.length;
  const last = Math.max(0, Math.min(n - 1, upTo));
  const top = 8;
  const h = height - top - 6;
  const pts = values.slice(0, last + 1).map((v, i) => ({
    x: n > 1 ? 6 + (i / (n - 1)) * (w - 12) : w / 2,
    y: top + (1 - Math.max(0, Math.min(1, v))) * h,
  }));
  let d = '';
  pts.forEach((p, i) => {
    if (i === 0) d = `M${p.x} ${p.y}`;
    else {
      const q = pts[i - 1];
      const mx = (q.x + p.x) / 2;
      d += ` C${mx} ${q.y} ${mx} ${p.y} ${p.x} ${p.y}`;
    }
  });
  const end = pts[pts.length - 1];
  return (
    <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && end ? (
        <Svg width={w} height={height}>
          {[0, 0.5, 1].map((t) => (
            <Line key={t} x1={0} x2={w} y1={top + t * h} y2={top + t * h} stroke={c.border} strokeWidth={1} />
          ))}
          {pts.length > 1 ? <Path d={`${d} L${end.x} ${height} L0 ${height} Z`} fill={stroke} fillOpacity={0.14} /> : null}
          {pts.length > 1 ? <Path d={d} stroke={stroke} strokeWidth={2.5} strokeLinecap="round" fill="none" /> : null}
          <Line x1={end.x} x2={end.x} y1={0} y2={height} stroke={c.text} strokeWidth={1} />
          <Circle cx={end.x} cy={end.y} r={4.5} fill={stroke} />
        </Svg>
      ) : null}
    </View>
  );
}
