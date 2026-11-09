import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Txt } from './ui';

export function Avatar({ uri, name, size = 44 }: { uri?: string | null; name?: string | null; size?: number }) {
  const { c } = useTheme();
  // Photos are stored on the device that picked them; elsewhere, fall back to initials.
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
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
      {uri && !failed ? (
        <Image source={{ uri }} style={{ width: size, height: size }} onError={() => setFailed(true)} />
      ) : (
        <Txt variant="heading" tone="accent" style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }}>
          {initials || '✦'}
        </Txt>
      )}
    </View>
  );
}
