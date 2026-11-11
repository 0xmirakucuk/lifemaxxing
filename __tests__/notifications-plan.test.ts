import { COPY, fill, pickCopy } from '../src/domain/notificationCopy';
import { PLAN_DAYS, planEngagement, reminderMinute, type EngagementPrefs, type EngagementState } from '../src/domain/notificationPlan';

const prefs: EngagementPrefs = {
  daily: true,
  smartTiming: false,
  dailyTime: '09:00',
  streak: true,
  comeback: true,
  quietStart: '22:00',
  quietEnd: '07:30',
};

// Wednesday 11 Nov 2026, 07:00 local
const now = new Date(2026, 10, 11, 7, 0);
const state: EngagementState = {
  now,
  lang: 'en',
  name: 'Mira',
  lastActive: now,
  todayActive: false,
  todayOpen: 3,
  streak: 12,
  logMinutes: [],
};

const plan = (s: Partial<EngagementState> = {}, p: Partial<EngagementPrefs> = {}) => planEngagement({ ...state, ...s }, { ...prefs, ...p });
const onDay = (list: ReturnType<typeof plan>, offset: number) =>
  list.filter((n) => n.at.getDate() === new Date(2026, 10, 11 + offset).getDate() && n.at.getMonth() === new Date(2026, 10, 11 + offset).getMonth());

describe('engagement notification plan', () => {
  test('never more than two per day', () => {
    const list = plan();
    for (let d = 0; d < PLAN_DAYS; d++) expect(onDay(list, d).length).toBeLessThanOrEqual(2);
  });

  test('today: daily reminder with the real quest count, plus the evening streak nudge', () => {
    const today = onDay(plan(), 0);
    expect(today.map((n) => n.ref.split(':')[1])).toEqual(['daily', 'streak']);
    expect(today[0].at.getHours()).toBe(9);
    expect(today[0].body).toContain('3');
    expect(today[1].at.getHours()).toBe(20);
    expect(today[1].at.getMinutes()).toBe(30);
    expect(today[1].title + today[1].body).toContain('12');
  });

  test('no streak nudge today once there is activity', () => {
    const today = onDay(plan({ todayActive: true, todayOpen: 1 }), 0);
    expect(today.some((n) => n.ref.includes(':streak:'))).toBe(false);
  });

  test('nothing today when every quest is done', () => {
    expect(onDay(plan({ todayActive: true, todayOpen: 0 }), 0)).toHaveLength(0);
  });

  test('past times are not scheduled', () => {
    const today = onDay(plan({ now: new Date(2026, 10, 11, 21, 0), lastActive: new Date(2026, 10, 11, 21, 0) }), 0);
    expect(today).toHaveLength(0);
  });

  test('tomorrow keeps the streak only if today was active', () => {
    const active = onDay(plan({ todayActive: true, todayOpen: 0 }), 1).find((n) => n.ref.includes(':streak:'))!;
    const idle = onDay(plan({ todayActive: false }), 1).find((n) => n.ref.includes(':streak:'))!;
    expect(active.title + active.body).toContain('12');
    expect(idle.title + idle.body).not.toContain('12');
  });

  test('come-back: normal for 2 days, one nudge on day 3, a last one on day 7, then silence', () => {
    const list = plan();
    expect(onDay(list, 1)).toHaveLength(2);
    expect(onDay(list, 2)).toHaveLength(2);
    expect(onDay(list, 3).map((n) => n.ref.split(':')[1])).toEqual(['comeback3']);
    expect(onDay(list, 4)).toHaveLength(0);
    expect(onDay(list, 5)).toHaveLength(0);
    expect(onDay(list, 6)).toHaveLength(0);
    // last opened 4 days ago: day 3 offset from then is day 7 of the window
    const later = plan({ lastActive: new Date(2026, 10, 7, 12, 0) });
    expect(onDay(later, 3).map((n) => n.ref.split(':')[1])).toEqual(['comeback7']);
    expect(later.filter((n) => n.at > new Date(2026, 10, 14, 23, 59))).toHaveLength(0);
  });

  test('switches respect preferences', () => {
    expect(plan({}, { daily: false }).some((n) => n.ref.includes(':daily:'))).toBe(false);
    expect(plan({}, { streak: false }).some((n) => n.ref.includes(':streak:'))).toBe(false);
    expect(plan({}, { comeback: false }).some((n) => n.ref.includes(':comeback'))).toBe(false);
  });

  test('quiet hours: daily moves to the end of quiet hours, streak is skipped', () => {
    const list = plan({}, { dailyTime: '06:00', quietStart: '20:00', quietEnd: '08:00' });
    const today = onDay(list, 0);
    expect(today.map((n) => n.ref.split(':')[1])).toEqual(['daily']);
    expect(today[0].at.getHours()).toBe(8);
  });

  test('smart timing: an hour before the usual time, clamped to 08:00–20:00', () => {
    const at = (h: number, m = 0) => h * 60 + m;
    expect(reminderMinute({ smartTiming: true, dailyTime: '09:00' }, [at(18), at(19), at(18, 30), at(19, 10), at(18, 50)])).toBe(at(17, 50));
    expect(reminderMinute({ smartTiming: true, dailyTime: '09:00' }, [at(6), at(6), at(6), at(6), at(6)])).toBe(at(8));
    expect(reminderMinute({ smartTiming: true, dailyTime: '09:00' }, [at(23), at(23), at(23), at(23), at(23)])).toBe(at(20));
    // not enough history, or switched off: the chosen time
    expect(reminderMinute({ smartTiming: true, dailyTime: '10:15' }, [at(18)])).toBe(at(10, 15));
    expect(reminderMinute({ smartTiming: false, dailyTime: '10:15' }, [at(18), at(18), at(18), at(18), at(18)])).toBe(at(10, 15));
  });

  test('Turkish copy when the device is Turkish', () => {
    const today = onDay(plan({ lang: 'tr' }), 0);
    const trBodies = COPY.tr.dailyCount.map((c) => c.body.replace('{count}', '3'));
    expect(trBodies).toContain(today[0].body);
  });
});

describe('notification copy', () => {
  test('consecutive days never repeat the same line', () => {
    for (let d = 0; d < 30; d++) {
      expect(pickCopy('en', 'dailyGeneric', d, { name: 'Mira' })).not.toEqual(pickCopy('en', 'dailyGeneric', d + 1, { name: 'Mira' }));
    }
  });

  test('templates needing a missing name are skipped', () => {
    for (let d = 0; d < 20; d++) expect(JSON.stringify(pickCopy('tr', 'dailyGeneric', d, {}))).not.toContain('{name}');
    expect(fill({ title: 'Hey {name}', body: 'x' }, {})).toBeNull();
  });

  test('every template has a Turkish and English version of each kind', () => {
    for (const kind of Object.keys(COPY.en) as (keyof typeof COPY.en)[]) {
      expect(COPY.tr[kind].length).toBe(COPY.en[kind].length);
    }
  });
});
