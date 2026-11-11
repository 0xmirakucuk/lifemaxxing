import { createArea, listAreas } from '../db/repos/areas';
import { listGoals } from '../db/repos/goals';
import type { IconName } from '../components/ui/Icon';
import { createAreaFromTemplate, createGoalFromTemplate } from './demo';
import { AREA_TEMPLATES, type AreaTemplate, type GoalTemplate } from './templates';

/**
 * Onboarding answers -> Life Areas and a small starter plan.
 * "What do you want to change?" picks areas; "How much time a day?" decides how many
 * goals we suggest and how big they are.
 */

export type Motivation = 'discipline' | 'health' | 'career' | 'learning' | 'relationships' | 'finance';
export type Minutes = 5 | 10 | 20 | 30;

type AreaSpec = Omit<AreaTemplate, 'key'>;

const area = (key: string): AreaSpec => {
  const t = AREA_TEMPLATES.find((a) => a.key === key)!;
  return { name: t.name, description: t.description, color: t.color, icon: t.icon, cover: t.cover };
};

export const MOTIVATIONS: { key: Motivation; label: string; detail: string; icon: IconName; area: AreaSpec }[] = [
  {
    key: 'discipline',
    label: 'Be more disciplined',
    detail: 'Show up, even on slow days',
    icon: 'flash-outline',
    area: { name: 'Discipline', description: 'Show up, even on slow days.', color: '#A78BFA', icon: 'flash-outline', cover: 'mountains' },
  },
  { key: 'health', label: 'Get healthier', detail: 'Move more, feel better', icon: 'barbell-outline', area: area('health') },
  { key: 'career', label: 'Grow my career', detail: 'Skills, projects, people', icon: 'briefcase-outline', area: area('career') },
  { key: 'learning', label: 'Keep learning', detail: 'Read, wonder, reflect', icon: 'bulb-outline', area: area('intellectual') },
  { key: 'relationships', label: 'Deepen relationships', detail: 'Friends, family, new people', icon: 'people-outline', area: area('social') },
  {
    key: 'finance',
    label: 'Get my money right',
    detail: 'Spend on purpose, save more',
    icon: 'cash-outline',
    area: { name: 'Finance', description: 'Spend on purpose, save more.', color: '#7FB4E8', icon: 'cash-outline', cover: 'skyline' },
  },
];

export const TIME_OPTIONS: { minutes: Minutes; label: string; detail: string }[] = [
  { minutes: 5, label: '5 min a day', detail: 'Casual' },
  { minutes: 10, label: '10 min a day', detail: 'Regular' },
  { minutes: 20, label: '20 min a day', detail: 'Serious' },
  { minutes: 30, label: '30 min a day', detail: 'Intense' },
];

const GOALS_FOR_TIME: Record<Minutes, number> = { 5: 1, 10: 2, 20: 2, 30: 3 };

const daily = { kind: 'daily' } as const;
const weekly = { kind: 'weekly', interval: 1 } as const;
const binary = (title: string, recurrence: GoalTemplate['recurrence'] = daily) =>
  ({ area: '', title, type: 'binary', recurrence, target: 1, unit: 'done' }) satisfies GoalTemplate;
const minutes = (title: string, target: number) =>
  ({ area: '', title, type: 'quantitative', recurrence: daily, target, unit: 'minutes' }) satisfies GoalTemplate;

/** Primary and secondary suggestion per motivation, sized by daily minutes. */
const SUGGESTIONS: Record<Motivation, ((m: Minutes) => GoalTemplate)[]> = {
  discipline: [() => binary('Plan tomorrow'), (m) => minutes(`Phone-free ${m * 2} minutes`, m * 2)],
  health: [(m) => minutes(`Move ${m} minutes`, m), () => ({ area: '', title: 'Drink 6 glasses of water', type: 'quantitative', recurrence: daily, target: 6, unit: 'glasses' })],
  career: [(m) => minutes(`Deep work ${m * 2} minutes`, m * 2), () => binary('Reach out to one contact', weekly)],
  learning: [(m) => minutes(`Read ${m} minutes`, m), () => binary('Write down one thing I learned')],
  relationships: [() => binary('Message someone you care about'), () => binary('Plan time with a friend', weekly)],
  finance: [() => binary('Log today’s spending'), () => binary('Move money to savings', weekly)],
};

export interface Draft {
  key: string;
  motivation: Motivation;
  template: GoalTemplate;
  selected: boolean;
}

/** Primaries first (in the order chosen), then secondaries, up to the count for the time budget. */
export function suggestPlan(motivations: Motivation[], m: Minutes): Draft[] {
  const order = motivations.length ? motivations : (['discipline'] as Motivation[]);
  const count = GOALS_FOR_TIME[m];
  const out: Draft[] = [];
  for (let tier = 0; tier < 2 && out.length < count; tier++) {
    for (const mot of order) {
      if (out.length >= count) break;
      const make = SUGGESTIONS[mot][tier];
      if (make) out.push({ key: `${mot}-${tier}`, motivation: mot, template: make(m), selected: true });
    }
  }
  return out;
}

/** Creates the chosen areas and goals. Safe to call again: existing names are reused, not duplicated. */
export function applyPlan(motivations: Motivation[], drafts: Draft[]) {
  const areas = new Map(listAreas(true).map((a) => [a.name, a.id]));
  const goals = new Set(listGoals({ includeArchived: true }).map((g) => g.title));
  const areaIdFor = (mot: Motivation) => {
    const spec = MOTIVATIONS.find((x) => x.key === mot)!.area;
    let id = areas.get(spec.name);
    if (!id) {
      const tpl = AREA_TEMPLATES.find((t) => t.name === spec.name);
      id = (tpl ? createAreaFromTemplate(tpl) : createArea(spec)).id;
      areas.set(spec.name, id);
    }
    return id;
  };
  for (const mot of motivations) areaIdFor(mot);
  for (const d of drafts) {
    if (!d.selected || !d.template.title.trim() || goals.has(d.template.title)) continue;
    createGoalFromTemplate(d.template, areaIdFor(d.motivation));
    goals.add(d.template.title);
  }
}
