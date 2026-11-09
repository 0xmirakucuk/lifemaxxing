import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Cihazın hangi cam seviyesini gösterebileceği:
 *  - `liquid`: iOS 26+ gerçek Liquid Glass (kırılma, specular, morph).
 *  - `blur`:   iOS < 26, Android 12+, web — blur + highlight ile yaklaşık cam.
 *  - `solid`:  Kullanıcı "Reduce Transparency" açmış — opak yüzey.
 */
export type GlassCapability = 'liquid' | 'blur' | 'solid';

const liquidAvailable =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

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
    // Android'de karşılığı yok; API yalnızca iOS'ta anlamlı.
    if (Platform.OS !== 'ios') return;

    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => mounted && setReduceTransparency(value))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      setReduceTransparency,
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  if (reduceTransparency) return 'solid';
  return liquidAvailable ? 'liquid' : 'blur';
}
