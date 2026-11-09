import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { GlassBackdrop } from '@/components/glass/blur-target';
import { Ambient, Motion } from '@/constants/theme';
import { useScheme } from '@/hooks/use-theme';

type AmbientBackgroundProps = {
  /**
   * 0–1 arası günlük ilerleme. Arttıkça "büyüme" (yeşil) blob'u büyür ve parlar —
   * cam yüzeyler bu rengi kırdığı için tüm arayüz ilerlemeyle birlikte ısınır.
   */
  energy?: number;
};

/**
 * Camın arkasındaki canlı katman. Liquid Glass ancak arkasında renk ve hareket varsa "sıvı" görünür;
 * düz beyaz/siyah üstünde sıradan bir blur'dan farkı kalmaz.
 */
export function AmbientBackground({ energy = 0 }: AmbientBackgroundProps) {
  const scheme = useScheme();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    t.value = withRepeat(
      withTiming(1, { duration: Motion.ambientDurationMs, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [reduceMotion, t]);

  const palette = Ambient[scheme];
  const size = Math.max(width, height) * 0.9;
  const e = Math.min(Math.max(energy, 0), 1);

  return (
    <GlassBackdrop style={{ backgroundColor: palette.base }}>
      <Blob t={t} color={palette.blobs[0]} size={size * (0.8 + e * 0.5)} x={-0.25 * width} y={-0.15 * height} dx={60} dy={40} opacity={0.65 + e * 0.35} />
      <Blob t={t} color={palette.blobs[1]} size={size * 0.85} x={0.35 * width} y={0.05 * height} dx={-50} dy={70} opacity={0.75} />
      <Blob t={t} color={palette.blobs[2]} size={size * 0.7} x={-0.1 * width} y={0.5 * height} dx={70} dy={-40} opacity={0.6} />
      <Blob t={t} color={palette.blobs[3]} size={size * 0.8} x={0.4 * width} y={0.6 * height} dx={-60} dy={-60} opacity={0.7} />
      {/* Hafif gren yerine çok ince bir vinyet: kenarlarda derinlik */}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: `radial-gradient(ellipse at center, transparent 55%, ${
              scheme === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.35)'
            } 100%)`,
          },
        ]}
      />
    </GlassBackdrop>
  );
}

type BlobProps = {
  t: SharedValue<number>;
  color: string;
  size: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  opacity: number;
};

function Blob({ t, color, size, x, y, dx, dy, opacity }: BlobProps) {
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x + interpolate(t.value, [0, 1], [0, dx]) },
      { translateY: y + interpolate(t.value, [0, 1], [0, dy]) },
      { scale: interpolate(t.value, [0, 0.5, 1], [1, 1.08, 1]) },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.blob,
        {
          width: size,
          height: size,
          opacity,
          backgroundImage: `radial-gradient(circle at center, ${color} 0%, ${color}00 70%)`,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
