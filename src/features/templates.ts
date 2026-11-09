import type { GoalType, Recurrence } from '../domain/types';

export interface AreaTemplate {
  key: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  cover: string;
}

/** Suggestions only — users can create any categories they like. */
export const AREA_TEMPLATES: AreaTemplate[] = [
  { key: 'academic', name: 'Academic Excellence', description: 'Study with depth and consistency.', color: '#A78BFA', icon: 'school-outline', cover: 'temple' },
  { key: 'career', name: 'Career Capital', description: 'Build skills, projects and connections.', color: '#7FB4E8', icon: 'briefcase-outline', cover: 'skyline' },
  { key: 'intellectual', name: 'Intellectual Growth', description: 'Read, wonder, reflect.', color: '#E88FB4', icon: 'bulb-outline', cover: 'library' },
  { key: 'health', name: 'Health & Adventure', description: 'Move, explore, feel alive.', color: '#7FD1AE', icon: 'barbell-outline', cover: 'mountains' },
  { key: 'language', name: 'Language Development', description: 'Speak the world’s languages.', color: '#E8C66A', icon: 'chatbubbles-outline', cover: 'harbor' },
  { key: 'social', name: 'Social & Travel', description: 'People, places and new horizons.', color: '#F4AE79', icon: 'airplane-outline', cover: 'city' },
];

export interface GoalTemplate {
  area: string; // AreaTemplate key
  title: string;
  type: GoalType;
  recurrence: Recurrence;
  target: number;
  unit: string;
  milestones?: string[];
  durationDays?: number; // for range goals
}

export const GOAL_TEMPLATES: GoalTemplate[] = [
  { area: 'academic', title: 'Study 3 hours', type: 'quantitative', recurrence: { kind: 'daily' }, target: 180, unit: 'minutes' },
  {
    area: 'career',
    title: 'Complete a portfolio project',
    type: 'milestone',
    recurrence: { kind: 'range' },
    target: 0,
    unit: 'milestones',
    milestones: ['Research', 'Design', 'Development', 'Testing', 'Deployment'],
    durationDays: 120,
  },
  { area: 'career', title: 'Attend a career event', type: 'binary', recurrence: { kind: 'monthly' }, target: 1, unit: 'done' },
  { area: 'intellectual', title: 'Read 30 minutes', type: 'quantitative', recurrence: { kind: 'daily' }, target: 30, unit: 'minutes' },
  { area: 'intellectual', title: 'Visit a museum & write a reflection', type: 'binary', recurrence: { kind: 'weekly', interval: 2 }, target: 1, unit: 'done' },
  { area: 'health', title: 'Work out', type: 'quantitative', recurrence: { kind: 'weekly', interval: 1 }, target: 3, unit: 'workouts' },
  { area: 'health', title: 'Walk 7,000 steps', type: 'quantitative', recurrence: { kind: 'daily' }, target: 7000, unit: 'steps' },
  { area: 'health', title: 'Go on a hike or adventure', type: 'binary', recurrence: { kind: 'monthly' }, target: 1, unit: 'done' },
  { area: 'language', title: 'Study Italian', type: 'quantitative', recurrence: { kind: 'weekly', interval: 1 }, target: 3, unit: 'hours' },
  { area: 'language', title: 'Practice spoken English', type: 'binary', recurrence: { kind: 'daily' }, target: 1, unit: 'done' },
  { area: 'social', title: 'Explore a new Milan location', type: 'binary', recurrence: { kind: 'weekly', interval: 1 }, target: 1, unit: 'done' },
  { area: 'social', title: 'Visit a new country or Italian city', type: 'binary', recurrence: { kind: 'monthly' }, target: 1, unit: 'done' },
  { area: 'social', title: 'Attend a social event', type: 'binary', recurrence: { kind: 'weekly', interval: 2 }, target: 1, unit: 'done' },
  { area: 'social', title: 'Make meaningful new contacts', type: 'quantitative', recurrence: { kind: 'weekly', interval: 1 }, target: 5, unit: 'contacts' },
];

export const UNIT_PRESETS = ['minutes', 'hours', 'steps', 'pages', 'reps', 'times'] as const;
