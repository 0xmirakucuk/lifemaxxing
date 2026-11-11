/**
 * Notification copy (TR / EN). Tone: supportive with a light, playful touch —
 * never guilt-tripping. Placeholders: {name}, {count}, {streak}, {next}.
 * Templates that use {name} or {count} are skipped when that value is missing.
 */

export type Lang = 'en' | 'tr';
export interface Copy {
  title: string;
  body: string;
}
export type CopyKind = 'dailyCount' | 'dailyGeneric' | 'streakKeep' | 'streakStart' | 'comeback1' | 'comeback2';

const c = (title: string, body: string): Copy => ({ title, body });

export const COPY: Record<Lang, Record<CopyKind, Copy[]>> = {
  en: {
    dailyCount: [
      c('Your day is ready', '{count} quests on the list. Start with the easiest one ☕'),
      c('Small steps, big you', '{count} quests today. One at a time is plenty.'),
      c('Hey {name} 👋', '{count} quests are waiting. Five minutes is enough to start.'),
      c('Today’s plan', '{count} quests, zero pressure. Pick one and go.'),
      c('Ready when you are', '{count} quests today. Future you says thanks in advance.'),
    ],
    dailyGeneric: [
      c('Good morning ☀️', 'A new day, a fresh page. What’s one thing you’ll do for yourself?'),
      c('Tiny wins count', 'Open LifeMaxxing and tick off one quest. That’s the whole trick.'),
      c('Hey {name}', 'Your quests are lined up. Let’s make today a good one.'),
      c('Momentum check', 'Two minutes now beats two hours someday.'),
      c('You’ve got this', 'Start small. Consistency does the heavy lifting.'),
      c('Today’s page is blank ✍️', 'Write the first line with one small quest.'),
      c('Quick one?', 'A single step keeps the habit alive.'),
      c('Level up time', 'Every quest is XP for the real you.'),
    ],
    streakKeep: [
      c('{streak}-day streak 🔥', 'Your streak is waiting. One small step keeps it going.'),
      c('Don’t let the fire fade 🔥', '{streak} days strong. A two-minute quest is all it takes tonight.'),
      c('Still time today', 'Keep your {streak}-day streak alive before bed.'),
      c('{name}, quick save?', 'One quest tonight and your {streak}-day streak lives on.'),
      c('Evening check-in 🌙', '{streak} days in a row. Let’s make it {next}.'),
      c('Your future self is watching 👀', 'In a good way. Tick one quest to keep the {streak}-day streak.'),
    ],
    streakStart: [
      c('Fresh start tonight ✨', 'One quest today starts a new streak.'),
      c('Day one is the best day', 'Tick a single quest and your streak begins.'),
      c('Still time today', 'Two minutes tonight is a great beginning.'),
      c('Hey {name}, small one?', 'Start a streak with the easiest quest on your list.'),
    ],
    comeback1: [
      c('We saved your spot', 'Picking up where you left off takes one minute.'),
      c('Miss you, {name} 💜', 'No pressure. One small quest and you’re back.'),
      c('Fresh start, no guilt', 'Every streak starts at one. Want to start today?'),
    ],
    comeback2: [
      c('Still here for you', 'Whenever you’re ready, your goals are where you left them.'),
      c('A gentle hello 👋', 'A week off is fine. One quest brings you back.'),
    ],
  },
  tr: {
    dailyCount: [
      c('Günün hazır', 'Listede {count} görev var. En kolayından başla ☕'),
      c('Küçük adımlar, büyük sen', 'Bugün {count} görev var. Teker teker yeter.'),
      c('Selam {name} 👋', '{count} görev seni bekliyor. Başlamak için 5 dakika yeter.'),
      c('Bugünün planı', '{count} görev, sıfır baskı. Birini seç ve başla.'),
      c('Hazır olduğunda buradayız', 'Bugün {count} görev var. Gelecekteki sen şimdiden teşekkür ediyor.'),
    ],
    dailyGeneric: [
      c('Günaydın ☀️', 'Yeni bir gün, temiz bir sayfa. Bugün kendin için ne yapacaksın?'),
      c('Küçük kazanımlar sayılır', 'LifeMaxxing’i aç, bir görev işaretle. Bütün sır bu.'),
      c('Selam {name}', 'Görevlerin sıraya girdi. Bugünü güzel bir gün yapalım.'),
      c('Ritim kontrolü', 'Şimdi iki dakika, “bir gün” iki saatten iyidir.'),
      c('Yaparsın', 'Küçük başla. Ağır işi süreklilik kaldırır.'),
      c('Bugünün sayfası boş ✍️', 'İlk satırı küçük bir görevle yaz.'),
      c('Hızlı bir tane?', 'Tek bir adım alışkanlığı canlı tutar.'),
      c('Seviye atlama vakti', 'Her görev, gerçek sen için XP.'),
    ],
    streakKeep: [
      c('{streak} günlük seri 🔥', 'Serin seni bekliyor. Tek küçük adım yeter.'),
      c('Ateşi söndürme 🔥', '{streak} gündür devam ediyorsun. Bu akşam iki dakikalık bir görev yeter.'),
      c('Bugün için hâlâ vakit var', 'Yatmadan önce {streak} günlük serini koru.'),
      c('{name}, hızlı bir kurtarış?', 'Bu akşam tek bir görev ve {streak} günlük serin devam eder.'),
      c('Akşam kontrolü 🌙', '{streak} gün üst üste. Hadi {next} yapalım.'),
      c('Gelecekteki sen izliyor 👀', 'İyi anlamda. {streak} günlük seri için bir görev işaretle.'),
    ],
    streakStart: [
      c('Bu akşam yeni bir başlangıç ✨', 'Bugün tek bir görev yeni bir seri başlatır.'),
      c('En güzel gün birinci gün', 'Bir görev işaretle, serin başlasın.'),
      c('Bugün için hâlâ vakit var', 'Bu akşam iki dakika harika bir başlangıç.'),
      c('Selam {name}, küçük bir tane?', 'Listendeki en kolay görevle bir seri başlat.'),
    ],
    comeback1: [
      c('Yerini koruduk', 'Kaldığın yerden devam etmek bir dakika sürer.'),
      c('Seni özledik {name} 💜', 'Baskı yok. Tek küçük görevle geri dönersin.'),
      c('Suçluluk yok, yeni başlangıç var', 'Her seri birle başlar. Bugün başlamak ister misin?'),
    ],
    comeback2: [
      c('Hâlâ buradayız', 'Ne zaman hazır olursan, hedeflerin bıraktığın yerde.'),
      c('Nazik bir merhaba 👋', 'Bir hafta ara vermek sorun değil. Tek bir görev seni geri getirir.'),
    ],
  },
};

export interface CopyVars {
  name?: string | null;
  count?: number;
  streak?: number;
}

/** Fills placeholders; returns null if the template needs a value that is missing. */
export function fill(copy: Copy, vars: CopyVars): Copy | null {
  const text = copy.title + copy.body;
  if (text.includes('{name}') && !vars.name) return null;
  if (text.includes('{count}') && !vars.count) return null;
  if ((text.includes('{streak}') || text.includes('{next}')) && vars.streak === undefined) return null;
  const sub = (s: string) =>
    s
      .replace(/\{name\}/g, vars.name ?? '')
      .replace(/\{count\}/g, String(vars.count ?? ''))
      .replace(/\{streak\}/g, String(vars.streak ?? ''))
      .replace(/\{next\}/g, String((vars.streak ?? 0) + 1));
  return { title: sub(copy.title), body: sub(copy.body) };
}

/**
 * Deterministic pick: the same day always gets the same line, consecutive days
 * get different lines (index walks the usable pool by day number).
 */
export function pickCopy(lang: Lang, kind: CopyKind, dayNumber: number, vars: CopyVars): Copy {
  const usable = COPY[lang][kind].map((t) => fill(t, vars)).filter((t): t is Copy => !!t);
  const pool = usable.length ? usable : COPY[lang][kind].map((t) => fill(t, { ...vars, name: vars.name || '🙂', count: vars.count || 1, streak: vars.streak ?? 0 })!);
  return pool[((dayNumber % pool.length) + pool.length) % pool.length];
}
