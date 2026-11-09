import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassButton } from '@/components/glass/glass-button';
import { GlassGroup } from '@/components/glass/glass-group';
import { GlassSurface } from '@/components/glass/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Motion, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type GlassHeaderProps = {
  title: string;
  subtitle: string;
  progress: number;
  streak: number;
};

export const HEADER_HEIGHT = 64;
const TRACK_WIDTH = 56;

/**
 * Yüzen cam header. İçerik altından akar; üstte "scroll edge" geçişi içeriği yumuşakça söndürür.
 * Sol pill ve sağ buton bir GlassGroup içinde — iOS 26'da birbirine yakın camlar tek kütle gibi davranır.
 */
export function GlassHeader({ title, subtitle, progress, streak }: GlassHeaderProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const fillStyle = useAnimatedStyle(() => ({
    width: withSpring(TRACK_WIDTH * Math.min(Math.max(progress, 0), 1), Motion.morph),
  }));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingTop: insets.top + Spacing.two }]}>
      {/* Scroll edge effect: içerik header'ın altına girerken söner, cam okunur kalır */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            height: insets.top + HEADER_HEIGHT + Spacing.five,
            backgroundImage: `linear-gradient(180deg, ${theme.background} 0%, ${theme.background}B3 45%, transparent 100%)`,
            opacity: 0.85,
          },
        ]}
      />

      <GlassGroup style={styles.row}>
        <GlassSurface radius={Radii.capsule} style={styles.pill}>
          <View style={styles.pillText}>
            <ThemedText type="headline" numberOfLines={1}>
              {title}
            </ThemedText>
            <ThemedText type="callout" themeColor="textSecondary" numberOfLines={1}>
              {subtitle}
            </ThemedText>
          </View>
          <View style={[styles.track, { backgroundColor: theme.track }]}>
            <Animated.View style={[styles.fill, { backgroundColor: theme.accent }, fillStyle]} />
          </View>
        </GlassSurface>

        <GlassSurface radius={Radii.capsule} interactive style={styles.streak}>
          <ThemedText type="headline">🔥 {streak}</ThemedText>
        </GlassSurface>

        <GlassButton
          icon={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }}
          accessibilityLabel="Profil"
          size="md"
        />
      </GlassGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  pill: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.four,
    paddingRight: Spacing.three,
    gap: Spacing.three,
  },
  pillText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  track: {
    width: TRACK_WIDTH,
    height: 6,
    borderRadius: Radii.capsule,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radii.capsule,
  },
  streak: {
    height: 48,
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
  },
});
