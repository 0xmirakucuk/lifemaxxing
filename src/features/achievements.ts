import { all, requireUserId } from '../db/client';
import { levelInfo } from '../db/repos/xp';

/**
 * Achievement definitions are derived from existing records (nothing extra
 * to sync or keep consistent). New achievements can be added here.
 */
export interface Achievement {
  key: string;
  title: string;
  description: string;
  icon: string;
  progress: number; // 0..1
  unlocked: boolean;
}

function count(sql: string): number {
  return all<{ n: number }>(sql, [requireUserId()])[0]?.n ?? 0;
}

export function evaluateAchievements(activityStreak: number): Achievement[] {
  const goals = count('SELECT COUNT(*) AS n FROM goals WHERE user_id = ? AND deleted_at IS NULL');
  const logs = count('SELECT COUNT(*) AS n FROM progress_logs WHERE user_id = ? AND deleted_at IS NULL');
  const sessions = count('SELECT COUNT(*) AS n FROM focus_sessions WHERE user_id = ? AND deleted_at IS NULL');
  const focusMin = Math.round(count('SELECT COALESCE(SUM(focus_seconds),0) AS n FROM focus_sessions WHERE user_id = ? AND deleted_at IS NULL') / 60);
  const milestones = count('SELECT COUNT(*) AS n FROM milestones WHERE user_id = ? AND deleted_at IS NULL AND completed_at IS NOT NULL');
  const notes = count('SELECT COUNT(*) AS n FROM notes WHERE user_id = ? AND deleted_at IS NULL');
  const completions = count("SELECT COUNT(*) AS n FROM xp_events WHERE user_id = ? AND deleted_at IS NULL AND revoked_at IS NULL AND source_key LIKE 'goal:%'");
  const level = levelInfo().level;
  const mk = (key: string, title: string, description: string, icon: string, value: number, target: number): Achievement => ({
    key, title, description, icon, progress: Math.min(1, value / target), unlocked: value >= target,
  });
  return [
    mk('first-goal', 'First Intention', 'Create your first goal.', 'flag-outline', goals, 1),
    mk('first-log', 'First Step', 'Log progress for the first time.', 'footsteps-outline', logs, 1),
    mk('ten-quests', 'Quest Keeper', 'Complete 10 goal periods.', 'ribbon-outline', completions, 10),
    mk('streak-7', 'Steady Rhythm', 'Be active 7 days in a row.', 'flame-outline', activityStreak, 7),
    mk('focus-10', 'Deep Diver', 'Finish 10 focus sessions.', 'hourglass-outline', sessions, 10),
    mk('focus-600', 'Ten Hours Within', 'Focus for 10 hours in total.', 'moon-outline', focusMin, 600),
    mk('milestone-1', 'Builder', 'Complete a project milestone.', 'construct-outline', milestones, 1),
    mk('notes-10', 'Reflective Mind', 'Write 10 notes.', 'book-outline', notes, 10),
    mk('level-5', 'Pathfinder', 'Reach level 5.', 'sparkles-outline', level, 5),
  ];
}
