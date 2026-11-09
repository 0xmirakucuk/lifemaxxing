import { View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { fonts } from '../theme/tokens';

export interface Bar {
  label: string;
  value: number;
  highlight?: boolean;
}

/**
 * Lightweight SVG bar chart (no extra dependency). `max` defaults to the
 * largest value; `target` draws a dashed reference line.
 */
export function BarChart({
  data,
  height = 140,
  width = 320,
  color,
  target,
  max,
  accessibilityLabel,
  formatValue,
}: {
  data: Bar[];
  height?: number;
  width?: number;
  color?: string;
  target?: number;
  max?: number;
  accessibilityLabel: string;
  formatValue?: (v: number) => string;
}) {
  const { c } = useTheme();
  const top = 16;
  const bottom = 22;
  const chartH = height - top - bottom;
  const peak = Math.max(max ?? 0, target ?? 0, ...data.map((d) => d.value), 1);
  const slot = width / Math.max(1, data.length);
  const barW = Math.max(4, Math.min(28, slot * 0.6));
  const y = (v: number) => top + chartH - (Math.max(0, v) / peak) * chartH;
  const showLabels = data.length <= 14;
  return (
    <View accessible accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line x1={0} x2={width} y1={top + chartH} y2={top + chartH} stroke={c.border} strokeWidth={1} />
        {target !== undefined && target > 0 ? (
          <Line x1={0} x2={width} y1={y(target)} y2={y(target)} stroke={c.peach} strokeWidth={1.5} strokeDasharray="5 5" opacity={0.9} />
        ) : null}
        {data.map((d, i) => {
          const x = i * slot + (slot - barW) / 2;
          const h = Math.max(d.value > 0 ? 3 : 0, top + chartH - y(d.value));
          return (
            <Rect
              key={i}
              x={x}
              y={top + chartH - h}
              width={barW}
              height={h}
              rx={Math.min(6, barW / 2)}
              fill={color ?? c.accent}
              opacity={d.highlight === false ? 0.45 : 1}
            />
          );
        })}
        {showLabels
          ? data.map((d, i) => (
              <SvgText key={`l${i}`} x={i * slot + slot / 2} y={height - 6} fontSize={10} fill={c.textMuted} textAnchor="middle" fontFamily={fonts.body}>
                {d.label}
              </SvgText>
            ))
          : null}
        {formatValue && data.length <= 8
          ? data.map((d, i) =>
              d.value > 0 ? (
                <SvgText key={`v${i}`} x={i * slot + slot / 2} y={y(d.value) - 4} fontSize={10} fill={c.text} textAnchor="middle" fontFamily={fonts.medium}>
                  {formatValue(d.value)}
                </SvgText>
              ) : null,
            )
          : null}
      </Svg>
    </View>
  );
}
