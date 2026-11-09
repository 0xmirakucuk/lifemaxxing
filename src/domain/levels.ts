/** Cumulative XP required to reach a level. L1 = 0, L2 = 100, L3 = 300, L4 = 600 … */
export function xpForLevel(level: number): number {
  const l = Math.max(1, Math.floor(level));
  return 50 * (l - 1) * l;
}

export function levelFromXp(xp: number): {
  level: number;
  current: number; // xp into the current level
  needed: number; // xp span of the current level
  ratio: number;
} {
  const total = Math.max(0, xp);
  let level = 1;
  while (xpForLevel(level + 1) <= total) level++;
  const base = xpForLevel(level);
  const needed = xpForLevel(level + 1) - base;
  const current = total - base;
  return { level, current, needed, ratio: current / needed };
}

const TITLES = ['Wanderer', 'Seeker', 'Apprentice', 'Pathfinder', 'Artisan', 'Scholar', 'Navigator', 'Luminary', 'Sage'];
export function levelTitle(level: number): string {
  return TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 3))];
}
