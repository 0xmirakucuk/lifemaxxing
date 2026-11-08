import { Image, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Txt } from './ui';

export function Avatar({ uri, name, size = 44 }: { uri?: string | null; name?: string | null; size?: number }) {
  const { c } = useTheme();
  const initials = (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return (
    <View
      accessibilityLabel={name ? `${name}'s avatar` : 'Avatar'}
      style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} />
      ) : (
        <Txt variant="heading" tone="accent" style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }}>
          {initials || '✦'}
        </Txt>
      )}
    </View>
  );
}
