import { create } from 'zustand';
import {
  adoptLocalData,
  getDb,
  warmupDb,
  kvGet,
  kvSet,
  newId,
  setCurrentUserId,
  wipeUserData,
} from '../db/client';
import { ensureUserRows, getPrefs, getProfile, updatePrefs } from '../db/repos/profile';
import type { ThemePref } from '../db/types';
import { currentSession, deleteRemoteAccount, signOutRemote } from '../services/auth';
import { cancelAllNotifications, startNotificationSync, stopNotificationSync } from '../services/notifications';
import { supabase } from '../services/supabase';
import { syncManager } from '../services/sync';
import type { ThemeStyle } from '../theme/tokens';
import { useUi } from './ui';

export type SessionStatus = 'booting' | 'signedOut' | 'ready';
export type SessionMode = 'cloud' | 'local';

interface SessionState {
  status: SessionStatus;
  mode: SessionMode | null;
  userId: string | null;
  email: string | null;
  onboarded: boolean;
  bootError: string | null;
  boot: () => Promise<void>;
  continueLocally: () => void;
  signedIn: (userId: string, email: string | null, displayName?: string | null) => void;
  completeOnboarding: () => void;
  setTheme: (t: ThemePref) => void;
  /** Device-local: the visual style is not synced, so each device can pick its own. */
  setThemeStyle: (s: ThemeStyle) => void;
  signOut: (opts?: { discardUnsynced?: boolean }) => Promise<void>;
  /** Leaves local-only mode to sign up / log in; local data is kept and uploaded after sign-in. */
  switchToAccount: () => void;
  deleteAccount: () => Promise<void>;
}

const KV_LOCAL_USER = 'local_user_id';
const KV_MODE = 'mode';
const KV_THEME = 'theme_pref';
const KV_STYLE = 'theme_style';

function applyUserPrefsToUi() {
  const prefs = getPrefs();
  if (prefs) {
    useUi.getState().setThemePref(prefs.theme);
    useUi.getState().setHaptics(prefs.haptics);
    kvSet(KV_THEME, prefs.theme);
  }
}

export const useSession = create<SessionState>((set, get) => {
  const activate = async (userId: string, mode: SessionMode, email: string | null, displayName?: string | null) => {
    setCurrentUserId(userId);
    if (mode === 'cloud' && !getProfile()) {
      // New device for this account: restore cloud data before creating defaults.
      set({ status: 'booting' });
      await syncManager.initialPull();
    }
    ensureUserRows(userId, displayName, mode === 'cloud');
    applyUserPrefsToUi();
    const pendingTheme = kvGet('pending_theme') as ThemePref | null;
    if (pendingTheme) {
      updatePrefs({ theme: pendingTheme });
      kvSet('pending_theme', null);
    }
    kvSet(KV_MODE, mode);
    if (mode === 'cloud') syncManager.start();
    startNotificationSync();
    set({ status: 'ready', mode, userId, email, onboarded: !!getProfile()?.onboarded });
  };

  return {
    status: 'booting',
    mode: null,
    userId: null,
    email: null,
    onboarded: false,
    bootError: null,

    async boot() {
      try {
        await warmupDb();
        getDb();
        const theme = kvGet(KV_THEME) as ThemePref | null;
        if (theme) useUi.getState().setThemePref(theme);
        const style = kvGet(KV_STYLE);
        if (style === 'coral' || style === 'lavender') useUi.getState().setThemeStyle(style);
        const session = await currentSession().catch(() => null);
        if (session?.user) {
          await activate(session.user.id, 'cloud', session.user.email ?? null);
        } else if (kvGet(KV_MODE) === 'local' && kvGet(KV_LOCAL_USER)) {
          await activate(kvGet(KV_LOCAL_USER)!, 'local', null);
        } else {
          set({ status: 'signedOut' });
        }
        supabase?.auth.onAuthStateChange((event, s) => {
          if (event === 'SIGNED_OUT' && get().mode === 'cloud' && get().status === 'ready') {
            // Session revoked or expired elsewhere.
            syncManager.stop();
            stopNotificationSync();
            setCurrentUserId(null);
            set({ status: 'signedOut', mode: null, userId: null, email: null });
          }
          if (event === 'TOKEN_REFRESHED' && s?.user && get().userId === s.user.id) syncManager.syncNow();
        });
      } catch (e) {
        set({ status: 'signedOut', bootError: e instanceof Error ? e.message : String(e) });
      }
    },

    continueLocally() {
      let id = kvGet(KV_LOCAL_USER);
      if (!id) {
        id = newId();
        kvSet(KV_LOCAL_USER, id);
      }
      void activate(id, 'local', null);
    },

    signedIn(userId, email, displayName) {
      const localId = kvGet(KV_LOCAL_USER);
      if (localId && localId !== userId) {
        // Upload anything created before signing in, instead of losing it.
        adoptLocalData(localId, userId);
        kvSet(KV_LOCAL_USER, null);
      }
      void activate(userId, 'cloud', email, displayName);
    },

    completeOnboarding() {
      set({ onboarded: true });
    },

    setTheme(t) {
      useUi.getState().setThemePref(t);
      kvSet(KV_THEME, t);
      if (get().userId) updatePrefs({ theme: t });
      else kvSet('pending_theme', t);
    },

    setThemeStyle(s) {
      useUi.getState().setThemeStyle(s);
      kvSet(KV_STYLE, s);
    },

    async signOut(opts) {
      const { mode, userId } = get();
      if (mode === 'cloud') {
        await syncManager.syncNow();
        if (syncManager.pending() > 0 && !opts?.discardUnsynced) {
          throw new Error('UNSYNCED');
        }
        syncManager.stop();
        await signOutRemote();
        // Private by default: cloud data is removed from this device on logout.
        if (userId) wipeUserData(userId);
      }
      stopNotificationSync();
      await cancelAllNotifications();
      setCurrentUserId(null);
      kvSet(KV_MODE, null);
      set({ status: 'signedOut', mode: null, userId: null, email: null, onboarded: false });
    },

    switchToAccount() {
      if (get().mode !== 'local') return;
      stopNotificationSync();
      setCurrentUserId(null);
      kvSet(KV_MODE, null);
      set({ status: 'signedOut', mode: null, userId: null, email: null, onboarded: false });
    },

    async deleteAccount() {
      const { mode, userId } = get();
      if (mode === 'cloud') {
        await deleteRemoteAccount();
        syncManager.stop();
      }
      stopNotificationSync();
      await cancelAllNotifications();
      if (userId) wipeUserData(userId);
      kvSet(KV_LOCAL_USER, null);
      kvSet(KV_MODE, null);
      setCurrentUserId(null);
      set({ status: 'signedOut', mode: null, userId: null, email: null, onboarded: false });
    },
  };
});
