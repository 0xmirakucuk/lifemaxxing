import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Which glass tier the device can show (DESIGN.md §5.2):
 *  - `liquid`: iOS 26+ native Liquid Glass.
 *  - `blur`:   older iOS, Android, web — blur + translucent fill + light edge.
 *  - `solid`:  Reduce Transparency is on — opaque surface.
 */
export type GlassCapability = 'liquid' | 'blur' | 'solid';

const liquidAvailable = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

export function useGlassCapability(): GlassCapability {
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const mq = globalThis.matchMedia?.('(prefers-reduced-transparency: reduce)');
      if (!mq) return;
      setReduceTransparency(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReduceTransparency(e.matches);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    if (Platform.OS !== 'ios') return;

    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((v) => mounted && setReduceTransparency(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  if (reduceTransparency) return 'solid';
  return liquidAvailable ? 'liquid' : 'blur';
}
