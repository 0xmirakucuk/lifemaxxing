import { GlassContainer } from 'expo-glass-effect';
import { View, type ViewProps } from 'react-native';
import { useGlassCapability } from './useGlassCapability';

/**
 * Neighbouring glass elements behave like one liquid mass on iOS 26: they merge
 * when close and separate like droplets. A plain View elsewhere.
 */
export function GlassGroup({ spacing = 16, children, ...rest }: ViewProps & { spacing?: number }) {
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
