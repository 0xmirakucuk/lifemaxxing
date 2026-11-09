import { transaction } from '../db/client';
import { createArea, listAreas } from '../db/repos/areas';
import { createGoal, listGoals } from '../db/repos/goals';
import { addLog } from '../db/repos/logs';
import { createNote } from '../db/repos/notes';
import { today } from '../db/repos/profile';
import { addDays } from '../domain/dates';
import { AREA_TEMPLATES, GOAL_TEMPLATES, type AreaTemplate, type GoalTemplate } from './templates';

export function createAreaFromTemplate(t: AreaTemplate) {
  return createArea({ name: t.name, description: t.description, color: t.color, icon: t.icon, cover: t.cover });
}

export function createGoalFromTemplate(t: GoalTemplate, areaId: string | null, startDate = today()) {
  return createGoal({
    title: t.title,
    areaId,
    type: t.type,
    priority: 'medium',
    recurrence: t.recurrence,
    targetValue: t.target,
    unit: t.unit,
    startDate,
    endDate: t.durationDays ? addDays(startDate, t.durationDays) : null,
    reminderTime: null,
    milestones: t.milestones,
  });
}

/**
 * Optional demo system. Only runs when the user explicitly asks for it.
 * Adds the example areas and goals plus two weeks of sample history.
 */
export function loadDemoData() {
  const start = addDays(today(), -14);
  const existingAreas = new Map(listAreas(true).map((a) => [a.name, a]));
  const existingGoals = new Set(listGoals({ includeArchived: true }).map((g) => g.title));
  transaction(() => {
    const areaIds: Record<string, string> = {};
    for (const t of AREA_TEMPLATES) {
      areaIds[t.key] = (existingAreas.get(t.name) ?? createAreaFromTemplate(t)).id;
    }
    for (const t of GOAL_TEMPLATES) {
      if (existingGoals.has(t.title)) continue;
      const g = createGoalFromTemplate(t, areaIds[t.area], start);
      // Sample history so charts and streaks have something to show.
      for (let i = 1; i <= 14; i++) {
        const day = addDays(start, i);
        const seed = (t.title.length * 7 + i * 13) % 10;
        if (t.type === 'quantitative' && t.recurrence.kind === 'daily' && seed < 7) {
          addLog({ goalId: g.id, amount: Math.round(t.target * (0.6 + seed / 10)), localDate: day, occurredAt: `${day}T12:00:00.000Z` });
        } else if (t.type === 'binary' && t.recurrence.kind === 'daily' && seed < 6) {
          addLog({ goalId: g.id, amount: 1, localDate: day, occurredAt: `${day}T12:00:00.000Z` });
        } else if (t.type === 'quantitative' && t.recurrence.kind === 'weekly' && i % 3 === 0) {
          addLog({ goalId: g.id, amount: t.unit === 'hours' ? 1 : 1, localDate: day, occurredAt: `${day}T12:00:00.000Z` });
        }
      }
    }
    createNote({
      title: 'Museum reflection — Pinacoteca di Brera',
      body: '## What did I see?\nHayez’s *The Kiss* in person.\n\n## What did I learn?\nRomanticism as a political language.\n\n## What surprised me?\nHow small some masterpieces are.\n\n## What would I like to explore further?\n- [ ] Read about the Risorgimento\n- [x] Visit Poldi Pezzoli next',
      area_id: areaIds.intellectual,
      category: 'Reflection',
      template: 'museum',
    });
  });
}
