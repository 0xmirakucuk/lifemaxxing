import { GlassContainer } from 'expo-glass-effect';
import { View, type ViewProps } from 'react-native';

import { GlassMergeSpacing } from '@/constants/theme';
import { useGlassCapability } from '@/hooks/use-glass-capability';

type GlassGroupProps = ViewProps & {
  /** Cam elemanların birbirine bu mesafeden yakınken birleşmeye başlaması. */
  spacing?: number;
};

/**
 * Birbirine yakın cam elemanları tek bir sıvı kütle gibi davranır: yaklaşınca birleşir,
 * uzaklaşınca damla gibi ayrılır. FAB menüsü, toolbar butonları gibi gruplar için kullan.
 * iOS 26 dışındaki platformlarda düz bir View'dır.
 */
export function GlassGroup({ spacing = GlassMergeSpacing, children, ...rest }: GlassGroupProps) {
  const capability = useGlassCapability();

  if (capability === 'liquid') {
    return (
      <GlassContainer spacing={spacing} {...rest}>
        {children}
      </GlassContainer>
    );
  }

  return <View {...rest}>{children}</View>;
}
