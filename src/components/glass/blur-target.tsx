import { BlurTargetView } from 'expo-blur';
import { createContext, useContext, useRef, type ComponentRef, type RefObject } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';

type TargetRef = RefObject<ComponentRef<typeof View> | null>;

const BlurTargetContext = createContext<TargetRef | null>(null);

/**
 * Android'de `BlurView` yalnızca bir `BlurTargetView`'in içeriğini bulanıklaştırabilir.
 * `GlassScope` ekran kökünde bir hedef ref'i paylaşır; `GlassBackdrop` (ambient arka plan) o ref'e
 * bağlanır, aynı scope içindeki tüm `GlassSurface`'ler de onu kırar.
 */
export function GlassScope({ children }: { children: React.ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  return <BlurTargetContext.Provider value={ref}>{children}</BlurTargetContext.Provider>;
}

/** Camın arkasında kalacak katman. iOS/web'de düz View, Android'de blur hedefi. */
export function GlassBackdrop({ children, style, ...rest }: ViewProps) {
  const ref = useContext(BlurTargetContext);

  if (Platform.OS !== 'android' || !ref) {
    return (
      <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none" {...rest}>
        {children}
      </View>
    );
  }

  return (
    <BlurTargetView ref={ref} style={[StyleSheet.absoluteFill, style]} pointerEvents="none" {...rest}>
      {children}
    </BlurTargetView>
  );
}

export function useBlurTarget() {
  return useContext(BlurTargetContext);
}
