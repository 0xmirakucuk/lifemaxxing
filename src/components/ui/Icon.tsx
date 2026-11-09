import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { useTheme } from '../../theme/ThemeProvider';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color }: { name: IconName | string; size?: number; color?: string }) {
  const { c } = useTheme();
  const valid = (name in Ionicons.glyphMap ? name : 'ellipse-outline') as IconName;
  return <Ionicons name={valid} size={size} color={color ?? c.text} />;
}
