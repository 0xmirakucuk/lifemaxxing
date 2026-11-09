import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/ambient-background';
import { GlassButton } from '@/components/glass/glass-button';
import { GlassGroup } from '@/components/glass/glass-group';
import { GlassScope } from '@/components/glass/blur-target';
import { GlassSurface } from '@/components/glass/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Pillars, Radii, Spacing, concentric } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const WEEK = [0.4, 0.7, 0.55, 0.9, 1, 0.6, 0.85];
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const CARD_RADIUS = Radii.xl;
const CARD_PADDING = Spacing.three;

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  return (
    <GlassScope>
      <View style={styles.screen}>
        <AmbientBackground energy={0.75} />

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Spacing.six + Spacing.four, paddingBottom: BottomTabInset + Spacing.five },
          ]}
          showsVerticalScrollIndicator={false}>
          <ThemedText type="largeTitle">İlerleme</ThemedText>

          {/* İçerik kartı: opak yüzey, canlı veri renkleri */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.surfaceStroke }]}>
            <ThemedText type="headline">Bu hafta</ThemedText>
            <View style={styles.chart}>
              {WEEK.map((v, i) => (
                <View key={DAYS[i]} style={styles.barCol}>
                  <View style={[styles.barTrack, { backgroundColor: theme.track }]}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${v * 100}%`,
                          backgroundImage: `linear-gradient(180deg, ${Pillars.wealth.color}, ${Pillars.sleep.color})`,
                        },
                      ]}
                    />
                  </View>
                  <ThemedText type="callout" themeColor="textSecondary">
                    {DAYS[i]}
                  </ThemedText>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.stats}>
            {[
              { label: 'Seri', value: '12 gün' },
              { label: 'Tamamlama', value: '%71' },
              { label: 'En güçlü', value: Pillars.body.label },
              { label: 'Gelişecek', value: Pillars.social.label },
            ].map((s) => (
              <View
                key={s.label}
                style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.surfaceStroke }]}>
                <ThemedText type="caption" themeColor="textSecondary">
                  {s.label}
                </ThemedText>
                <ThemedText type="title">{s.value}</ThemedText>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Kontrol katmanı: yüzen cam segment kontrolü + filtre butonu */}
        <View pointerEvents="box-none" style={[styles.toolbar, { top: insets.top + Spacing.two }]}>
          <GlassGroup style={styles.toolbarRow}>
            <GlassSurface style={styles.segment}>
              {['Hafta', 'Ay', 'Yıl'].map((label, i) => (
                <View
                  key={label}
                  style={[styles.segmentItem, i === 0 && { backgroundColor: theme.track }]}>
                  <ThemedText type="callout" themeColor={i === 0 ? 'text' : 'textSecondary'}>
                    {label}
                  </ThemedText>
                </View>
              ))}
            </GlassSurface>
            <GlassButton
              icon={{ ios: 'line.3.horizontal.decrease', android: 'filter_list', web: 'filter_list' }}
              accessibilityLabel="Filtre"
            />
          </GlassGroup>
        </View>
      </View>
    </GlassScope>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: {
    padding: CARD_PADDING,
    gap: Spacing.three,
    borderRadius: CARD_RADIUS,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  chart: {
    flexDirection: 'row',
    height: 160,
    gap: Spacing.two,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    borderRadius: concentric(CARD_RADIUS, CARD_PADDING, 8),
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: concentric(CARD_RADIUS, CARD_PADDING, 8),
    borderCurve: 'continuous',
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  stat: {
    flexGrow: 1,
    flexBasis: 140,
    padding: Spacing.three,
    gap: Spacing.one,
    borderRadius: Radii.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  toolbar: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    height: 48,
    alignItems: 'center',
  },
  segmentItem: {
    height: 40,
    paddingHorizontal: Spacing.three,
    // Kapsül içinde kapsül: eş merkezli (48/2 − 4 = 20)
    borderRadius: concentric(24, 4),
    justifyContent: 'center',
  },
});
