import type { SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { GlassButton } from '@/components/glass/glass-button';
import { GlassGroup } from '@/components/glass/glass-group';
import { BottomTabInset, Motion, Spacing } from '@/constants/theme';

type Action = {
  key: string;
  label: string;
  icon: SymbolViewProps['name'];
  onPress?: () => void;
};

type GlassFabMenuProps = {
  actions: Action[];
};

const FAB_SIZE = 60;
const STEP = 56;

/**
 * Birincil aksiyon (tek tint'li cam) + açılır menü.
 * Seçenekler FAB'ın içinden yaylı animasyonla çıkar; iOS 26'da GlassGroup sayesinde
 * damlanın bölünmesi gibi FAB'dan ayrılır, kapanırken geri birleşir (morph).
 */
export function GlassFabMenu({ actions }: GlassFabMenuProps) {
  const [open, setOpen] = useState(false);
  const progress = useDerivedValue<number>(() => withSpring(open ? 1 : 0, Motion.morph), [open]);

  const plusStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(progress.value, [0, 1], [0, 45])}deg` }],
  }));

  return (
    <View pointerEvents="box-none" style={styles.anchor}>
      <GlassGroup spacing={40} style={styles.group}>
        {actions.map((action, index) => (
          <MenuItem key={action.key} index={index} progress={progress} open={open}>
            <GlassButton
              label={action.label}
              icon={action.icon}
              size="md"
              onPress={() => {
                setOpen(false);
                action.onPress?.();
              }}
            />
          </MenuItem>
        ))}

        <Animated.View style={plusStyle}>
          <GlassButton
            kind="prominent"
            size="lg"
            icon={{ ios: 'plus', android: 'add', web: 'add' }}
            accessibilityLabel={open ? 'Menüyü kapat' : 'Yeni ekle'}
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen((v) => !v)}
          />
        </Animated.View>
      </GlassGroup>
    </View>
  );
}

function MenuItem({
  index,
  progress,
  open,
  children,
}: {
  index: number;
  progress: SharedValue<number>;
  open: boolean;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0, 1, 1]),
      transform: [
        { translateY: interpolate(p, [0, 1], [0, -(index + 1) * STEP]) },
        { scale: interpolate(p, [0, 1], [0.6, 1]) },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents={open ? 'auto' : 'none'}
      style={[styles.item, { bottom: (FAB_SIZE - 48) / 2 }, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: Spacing.three,
    bottom: BottomTabInset + Spacing.three,
  },
  group: {
    alignItems: 'flex-end',
  },
  item: {
    position: 'absolute',
    right: (FAB_SIZE - 48) / 2,
  },
});
