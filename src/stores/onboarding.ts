import { create } from 'zustand';
import type { Draft, Minutes, Motivation } from '../features/onboarding';

/** Answers collected across the onboarding screens (kept in memory until the plan is applied). */
interface OnboardingState {
  name: string;
  motivations: Motivation[];
  minutes: Minutes | null;
  drafts: Draft[];
  set: (patch: Partial<Omit<OnboardingState, 'set' | 'reset'>>) => void;
  reset: () => void;
}

const initial = { name: '', motivations: [] as Motivation[], minutes: null, drafts: [] as Draft[] };

export const useOnboarding = create<OnboardingState>((set) => ({
  ...initial,
  set: (patch) => set(patch),
  reset: () => set(initial),
}));
