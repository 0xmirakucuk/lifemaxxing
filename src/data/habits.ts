import type { SymbolViewProps } from 'expo-symbols';

import type { Pillar } from '@/constants/theme';

export type Habit = {
  id: string;
  title: string;
  detail: string;
  pillar: Pillar;
  icon: SymbolViewProps['name'];
  done: boolean;
};

/** Demo verisi — gerçek depolama eklenene kadar. */
export const initialHabits: Habit[] = [
  { id: 'wake', title: '06:30 kalkış', detail: 'Alarm ertelemeden', pillar: 'sleep', icon: { ios: 'sunrise.fill', android: 'wb_twilight', web: 'wb_twilight' }, done: true },
  { id: 'gym', title: 'Antrenman', detail: '45 dk · Push günü', pillar: 'body', icon: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center', web: 'fitness_center' }, done: true },
  { id: 'read', title: '20 sayfa oku', detail: 'Atomic Habits', pillar: 'mind', icon: { ios: 'book.fill', android: 'menu_book', web: 'menu_book' }, done: false },
  { id: 'water', title: '3 L su', detail: '1.8 / 3 L', pillar: 'body', icon: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' }, done: false },
  { id: 'call', title: 'Bir arkadaşı ara', detail: 'Haftada 2', pillar: 'social', icon: { ios: 'phone.fill', android: 'call', web: 'call' }, done: false },
  { id: 'save', title: 'Harcamaları kaydet', detail: 'Günlük bütçe', pillar: 'wealth', icon: { ios: 'creditcard.fill', android: 'credit_card', web: 'credit_card' }, done: false },
  { id: 'sleep', title: '23:00 ekran kapalı', detail: 'Uyku hijyeni', pillar: 'sleep', icon: { ios: 'moon.zzz.fill', android: 'bedtime', web: 'bedtime' }, done: false },
];
