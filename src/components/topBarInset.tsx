import { createContext, useContext } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme/tokens';

export const TOP_BAR_HEIGHT = 48;

/** Space screens leave at the top so content starts below the floating top bar. */
const TopBarInsetContext = createContext(0);
export const useTopBarInset = () => useContext(TopBarInsetContext);

export function TopBarInsetProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const value = enabled ? insets.top + spacing.sm + TOP_BAR_HEIGHT + spacing.lg : 0;
  return <TopBarInsetContext.Provider value={value}>{children}</TopBarInsetContext.Provider>;
}
