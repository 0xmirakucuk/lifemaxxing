import { create } from 'zustand';
import type { ThemePref } from '../db/types';

export type ToastKind = 'success' | 'error' | 'info' | 'xp';
export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

interface UiState {
  themePref: ThemePref;
  hapticsEnabled: boolean;
  toast: Toast | null;
  setThemePref: (t: ThemePref) => void;
  setHaptics: (on: boolean) => void;
  showToast: (message: string, kind?: ToastKind) => void;
  clearToast: (id: number) => void;
}

let toastId = 0;

export const useUi = create<UiState>((set) => ({
  themePref: 'system',
  hapticsEnabled: true,
  toast: null,
  setThemePref: (themePref) => set({ themePref }),
  setHaptics: (hapticsEnabled) => set({ hapticsEnabled }),
  showToast: (message, kind = 'info') => set({ toast: { id: ++toastId, message, kind } }),
  clearToast: (id) => set((s) => (s.toast?.id === id ? { toast: null } : s)),
}));

export const toast = (message: string, kind: ToastKind = 'info') => useUi.getState().showToast(message, kind);
