import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { create } from 'zustand';

export interface TopBarAction {
  label: string;
  run: () => void;
}

/** The "+" on the shared top bar does whatever the focused tab registered. */
export const useTopBar = create<{ add?: TopBarAction }>(() => ({}));

/** Register this screen's "+" action while it is focused. */
export function useTopBarAdd(label: string, run: () => void) {
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  }, [run]);

  useFocusEffect(
    useCallback(() => {
      const action: TopBarAction = { label, run: () => latest.current() };
      useTopBar.setState({ add: action });
      return () => {
        if (useTopBar.getState().add === action) useTopBar.setState({ add: undefined });
      };
    }, [label]),
  );
}
