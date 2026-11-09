import { StyleSheet, View } from 'react-native';
import { Illustration } from '../components/Illustration';
import { Card, Icon, ProgressBar, Screen, ScreenHeader, SectionHeader, Txt } from '../components/ui';
import { levelInfo, recentXp } from '../db/repos/xp';
import { formatKey, toDateKey } from '../domain/dates';
import { levelTitle, xpForLevel } from '../domain/levels';
import { XP_REWARDS } from '../domain/xp';
import { evaluateAchievements } from '../features/achievements';
import { currentActivityStreak } from '../features/stats';
import { useData, useToday } from '../hooks/useData';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';

export default function Achievements() {
  const { c } = useTheme();
  const today = useToday();
  const data = useData(() => {
    const streak = currentActivityStreak(today);
    return { level: levelInfo(), xp: recentXp(15), achievements: evaluateAchievements(streak) };
  }, [today]);
  if (!data) return null;
  const { level, xp, achievements } = data;
  const unlocked = achievements.filter((a) => a.unlocked).length;

  return (
    <Screen>
      <ScreenHeader title="Progress & achievements" />
      <View style={styles.hero}>
        <Illustration cover="cosmos" style={StyleSheet.absoluteFill} dim />
        <View style={{ padding: spacing.xl, flex: 1, justifyContent: 'flex-end' }}>
          <Txt variant="label" tone="light" style={{ opacity: 0.85 }}>
            {level.xp} XP total
          </Txt>
          <Txt variant="hero" tone="light">
            Level {level.level}
          </Txt>
          <Txt variant="quote" tone="light" style={{ opacity: 0.9, marginBottom: spacing.md }}>
            {levelTitle(level.level)}
          </Txt>
          <ProgressBar ratio={level.ratio} color="#F4AE79" track="rgba(246,241,233,0.22)" />
          <Txt variant="caption" tone="light" style={{ opacity: 0.85, marginTop: spacing.xs }}>
            {xpForLevel(level.level + 1) - level.xp} XP to level {level.level + 1}
          </Txt>
        </View>
      </View>

      <SectionHeader title={`Achievements · ${unlocked}/${achievements.length}`} />
      <View style={styles.grid}>
        {achievements.map((a) => (
          <Card key={a.key} style={[styles.badge, !a.unlocked && { opacity: 0.7 }]} accessibilityLabel={`${a.title}, ${a.unlocked ? 'unlocked' : `${Math.round(a.progress * 100)} percent`}. ${a.description}`}>
            <View style={[styles.icon, { backgroundColor: a.unlocked ? c.peachSoft : c.surfaceAlt }]}>
              <Icon name={a.unlocked ? a.icon : 'lock-closed-outline'} color={a.unlocked ? c.peach : c.textMuted} />
            </View>
            <Txt variant="bodyMedium" numberOfLines={1}>
              {a.title}
            </Txt>
            <Txt variant="caption" tone="muted" numberOfLines={2} style={{ minHeight: 36 }}>
              {a.description}
            </Txt>
            {!a.unlocked ? <ProgressBar ratio={a.progress} height={4} /> : null}
          </Card>
        ))}
      </View>

      <SectionHeader title="How XP works" />
      <Card alt>
        <Txt tone="muted">
          Daily goal completed: +{XP_REWARDS.dailyGoal} · Weekly or monthly target: +{XP_REWARDS.periodGoal} · Focus session (10+ min): +{XP_REWARDS.focusSession} · Project milestone: +{XP_REWARDS.milestone}
        </Txt>
        <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
          XP is awarded once per achievement and adjusts automatically if you correct or remove an entry.
        </Txt>
      </Card>

      <SectionHeader title="Recent XP" />
      {xp.length === 0 ? (
        <Txt tone="muted">Complete a quest to earn your first XP.</Txt>
      ) : (
        xp.map((e) => (
          <View key={e.id} style={styles.xpRow}>
            <Txt style={{ flex: 1 }}>{e.reason}</Txt>
            <Txt variant="caption" tone="muted" style={{ marginRight: spacing.md }}>
              {formatKey(toDateKey(e.updated_at))}
            </Txt>
            <Txt variant="bodyMedium" tone="peach">
              +{e.amount}
            </Txt>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 230, borderRadius: radii.xl, overflow: 'hidden', backgroundColor: '#17171F' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  badge: { width: '48.5%', gap: spacing.xs },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  xpRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
});
