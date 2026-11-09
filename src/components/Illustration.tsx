import { useId, useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Original procedural "atmospheric editorial" scenes drawn with SVG.
 * Every Life Area cover is one of these; no third-party artwork is used.
 */
export const COVERS = [
  { key: 'temple', label: 'Celestial temple' },
  { key: 'skyline', label: 'Ambition skyline' },
  { key: 'library', label: 'Dream library' },
  { key: 'mountains', label: 'Dawn peaks' },
  { key: 'harbor', label: 'Lighthouse harbor' },
  { key: 'city', label: 'Old-world city' },
  { key: 'aurora', label: 'Northern lights' },
  { key: 'dunes', label: 'Golden dunes' },
  { key: 'forest', label: 'Misty forest' },
  { key: 'cosmos', label: 'Quiet cosmos' },
] as const;
export type CoverKey = (typeof COVERS)[number]['key'];

interface Props {
  cover: string;
  style?: StyleProp<ViewStyle>;
  tint?: string; // area color, blended into the sky
  dim?: boolean; // darken for text legibility
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    return (s % 10000) / 10000;
  };
}

function Stars({ count, seed, maxY, color = '#FFF6E6' }: { count: number; seed: number; maxY: number; color?: string }) {
  const stars = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({ x: r() * 400, y: r() * maxY, s: 0.4 + r() * 1.2, o: 0.3 + r() * 0.7 }));
  }, [count, seed, maxY]);
  return (
    <G>
      {stars.map((st, i) => (
        <Circle key={i} cx={st.x} cy={st.y} r={st.s} fill={color} opacity={st.o} />
      ))}
    </G>
  );
}

const SKYLINE_WINDOWS = (() => {
  const r = rng(11);
  return Array.from({ length: 46 }, () => ({ x: 6 + r() * 388, y: 140 + r() * 90, o: 0.35 + r() * 0.6 }));
})();

type Sky = [string, string, string];
const SKIES: Record<CoverKey, Sky> = {
  temple: ['#1D1838', '#5B4A9B', '#F2B38A'],
  skyline: ['#0F2236', '#3B5A80', '#F0A57A'],
  library: ['#24163A', '#6A3F8C', '#D99BC4'],
  mountains: ['#1C2A4A', '#7C7FB8', '#F7C59A'],
  harbor: ['#132A3E', '#4E7FA6', '#F3C79A'],
  city: ['#2A1A33', '#8A4F70', '#F4B07E'],
  aurora: ['#07131F', '#123448', '#2C5A66'],
  dunes: ['#3A2346', '#B4637A', '#F6C27F'],
  forest: ['#14232A', '#3E5E5F', '#B9C9B4'],
  cosmos: ['#0B0A18', '#221C45', '#4A3A7A'],
};

export function Illustration({ cover, style, tint, dim }: Props) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (s: string) => `${s}${raw}`;
  const key = (COVERS.some((c) => c.key === cover) ? cover : 'cosmos') as CoverKey;
  const [top, mid, bottom] = SKIES[key];

  return (
    <View style={[styles.wrap, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="0.55" stopColor={mid} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
          <RadialGradient id={id('glow')} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor="#FFF4DC" stopOpacity="0.95" />
            <Stop offset="0.35" stopColor="#FFE2B8" stopOpacity="0.45" />
            <Stop offset="1" stopColor="#FFE2B8" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={id('fade')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity="0" />
            <Stop offset="0.55" stopColor="#000" stopOpacity="0.05" />
            <Stop offset="1" stopColor="#000" stopOpacity={dim ? '0.65' : '0.35'} />
          </LinearGradient>
          <LinearGradient id={id('aur')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#7FF0C2" stopOpacity="0" />
            <Stop offset="0.4" stopColor="#7FF0C2" stopOpacity="0.55" />
            <Stop offset="0.75" stopColor="#A78BFA" stopOpacity="0.5" />
            <Stop offset="1" stopColor="#A78BFA" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="400" height="240" fill={`url(#${id('sky')})`} />
        {tint ? <Rect width="400" height="240" fill={tint} opacity={0.12} /> : null}
        <Scene k={key} glow={`url(#${id('glow')})`} aurora={`url(#${id('aur')})`} />
        <Rect width="400" height="240" fill={`url(#${id('fade')})`} />
      </Svg>
    </View>
  );
}

function Scene({ k, glow, aurora }: { k: CoverKey; glow: string; aurora: string }) {
  switch (k) {
    case 'temple':
      return (
        <G>
          <Stars count={40} seed={3} maxY={110} />
          <Circle cx="200" cy="96" r="90" fill={glow} />
          <Circle cx="200" cy="96" r="26" fill="#FFF1D6" opacity={0.9} />
          {[-60, -30, 0, 30, 60].map((a, i) => (
            <Polygon key={i} points={`200,96 ${200 + a * 3 - 12},240 ${200 + a * 3 + 12},240`} fill="#FFF1D6" opacity={0.06} />
          ))}
          <G fill="#1B1530" opacity={0.92}>
            <Polygon points="110,150 200,118 290,150" />
            <Rect x="104" y="150" width="192" height="8" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Rect key={i} x={116 + i * 32} y="160" width="12" height="52" rx="2" />
            ))}
            <Rect x="98" y="212" width="204" height="7" />
            <Rect x="88" y="219" width="224" height="7" />
            <Rect x="0" y="226" width="400" height="14" />
          </G>
          <G fill="#FFF1D6" opacity={0.75}>
            <Rect x="40" y="70" width="18" height="4" rx="1" transform="rotate(-12 49 72)" />
            <Rect x="330" y="54" width="20" height="4" rx="1" transform="rotate(10 340 56)" />
            <Rect x="350" y="96" width="14" height="3" rx="1" transform="rotate(-6 357 97)" />
          </G>
        </G>
      );
    case 'skyline':
      return (
        <G>
          <Stars count={25} seed={7} maxY={90} />
          <Path d="M318 38 a22 22 0 1 0 14 40 a18 18 0 1 1 -14 -40z" fill="#FFF1D6" opacity={0.9} />
          <G fill="#1E3550" opacity={0.7}>
            {[[20, 120, 34], [60, 96, 26], [92, 132, 40], [140, 80, 30], [176, 110, 46], [228, 70, 28], [262, 118, 38], [306, 92, 30], [342, 126, 50]].map(([x, y, w], i) => (
              <Rect key={i} x={x} y={y} width={w} height={240 - y} />
            ))}
          </G>
          <G fill="#0E1C2C">
            {[[0, 160, 46], [50, 140, 30], [86, 170, 52], [146, 128, 36], [188, 150, 60], [254, 112, 34], [292, 156, 44], [342, 138, 58]].map(([x, y, w], i) => (
              <Rect key={i} x={x} y={y} width={w} height={240 - y} />
            ))}
            <Polygon points="254,112 271,84 288,112" />
          </G>
          <G fill="#F7C99A">
            {SKYLINE_WINDOWS.map((w, i) => (
              <Rect key={i} x={w.x} y={w.y} width="3" height="4" opacity={w.o} />
            ))}
          </G>
        </G>
      );
    case 'library':
      return (
        <G>
          <Stars count={50} seed={5} maxY={140} color="#FFE9F5" />
          <Circle cx="300" cy="62" r="20" fill="#F4D3E6" opacity={0.9} />
          <Ellipse cx="300" cy="62" rx="36" ry="7" fill="none" stroke="#F4D3E6" strokeWidth="2" opacity={0.6} />
          <G fill="#1F1230" opacity={0.92}>
            {[0, 1, 2, 3].map((i) => (
              <Path key={i} d={`M${20 + i * 96} 240 V140 a40 40 0 0 1 80 0 V240 z`} />
            ))}
          </G>
          <G stroke="#D99BC4" strokeWidth="2" opacity={0.45}>
            {[0, 1, 2, 3].map((i) =>
              [170, 188, 206, 224].map((y) => <Path key={`${i}-${y}`} d={`M${30 + i * 96} ${y} H${90 + i * 96}`} />),
            )}
          </G>
          <G fill="#F6C7DE" opacity={0.6}>
            {[0, 1, 2, 3].map((i) =>
              [0, 1, 2, 3, 4, 5].map((j) => (
                <Rect key={`${i}-${j}`} x={34 + i * 96 + j * 9} y={157 + ((i + j) % 3) * 18} width="5" height="12" rx="1" />
              )),
            )}
          </G>
        </G>
      );
    case 'mountains':
      return (
        <G>
          <Circle cx="270" cy="120" r="80" fill={glow} />
          <Circle cx="270" cy="120" r="22" fill="#FFE6C4" />
          <Path d="M0 170 L70 110 L120 150 L190 80 L260 150 L320 100 L400 160 V240 H0z" fill="#5C5F98" opacity={0.55} />
          <Path d="M0 190 L60 150 L130 190 L210 130 L290 190 L350 160 L400 185 V240 H0z" fill="#3A3D6E" opacity={0.85} />
          <Path d="M190 80 L206 94 L198 96 L190 90 L180 98 L176 92z" fill="#F6EEE6" opacity={0.8} />
          <Path d="M0 215 Q100 190 200 212 T400 205 V240 H0z" fill="#22244A" />
          <Path d="M160 240 Q190 226 210 214 T250 200" stroke="#F7C59A" strokeWidth="2" fill="none" opacity={0.5} strokeDasharray="4 5" />
          <G stroke="#2A2B50" strokeWidth="1.6" fill="none">
            <Path d="M90 60 l6 5 l6 -5" />
            <Path d="M110 48 l5 4 l5 -4" />
          </G>
        </G>
      );
    case 'harbor':
      return (
        <G>
          <Circle cx="130" cy="140" r="70" fill={glow} />
          <Circle cx="130" cy="140" r="20" fill="#FFE6C4" />
          <Rect x="0" y="158" width="400" height="82" fill="#1D3B57" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Rect key={i} x={110 - i * 4} y={166 + i * 11} width={40 + i * 8} height="2.5" rx="1" fill="#F7D3A6" opacity={0.55 - i * 0.07} />
          ))}
          <G fill="#10263A">
            <Path d="M300 158 L306 92 L318 92 L324 158z" />
            <Rect x="302" y="84" width="20" height="9" />
            <Polygon points="300,84 312,72 324,84" />
            <Path d="M260 158 Q330 140 400 150 V170 H260z" />
          </G>
          <Polygon points="312,88 400,70 400,106" fill="#FFF1D6" opacity={0.12} />
          <G fill="#10263A">
            <Path d="M200 176 h46 l-8 9 h-30z" />
            <Polygon points="222,174 222,134 244,172" />
            <Polygon points="219,174 219,144 204,172" />
          </G>
          <G fill="#F6EEE6" opacity={0.25}>
            <Ellipse cx="60" cy="60" rx="38" ry="12" />
            <Ellipse cx="250" cy="46" rx="30" ry="9" />
          </G>
        </G>
      );
    case 'city':
      return (
        <G>
          <Stars count={30} seed={9} maxY={90} />
          <Circle cx="80" cy="60" r="16" fill="#FFF1D6" opacity={0.9} />
          <Circle cx="80" cy="60" r="50" fill={glow} opacity={0.6} />
          <G fill="#4A2A45" opacity={0.65}>
            <Rect x="0" y="150" width="400" height="90" />
            <Circle cx="120" cy="150" r="30" />
            <Rect x="116" y="104" width="8" height="18" />
            <Circle cx="300" cy="148" r="22" />
          </G>
          <G fill="#26162A">
            <Rect x="150" y="128" width="110" height="112" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Polygon key={i} points={`${152 + i * 16},128 ${158 + i * 16},${86 + (i % 2) * 14} ${164 + i * 16},128`} />
            ))}
            <Polygon points="200,128 205,60 210,128" />
            <Rect x="0" y="176" width="150" height="64" />
            <Rect x="260" y="168" width="140" height="72" />
            <Path d="M20 176 v-16 h24 v16z M60 176 v-24 h18 v24z M290 168 v-20 h30 v20z M340 168 v-14 h26 v14z" />
          </G>
          <G fill="#F7C99A">
            {[[166, 150], [186, 150], [222, 150], [242, 150], [166, 176], [242, 176], [30, 190], [70, 196], [110, 188], [282, 186], [320, 194], [362, 184]].map(([x, y], i) => (
              <Rect key={i} x={x} y={y} width="6" height="9" rx="3" opacity={0.85} />
            ))}
            <Path d="M195 240 v-24 a10 10 0 0 1 20 0 v24z" opacity={0.6} />
          </G>
        </G>
      );
    case 'aurora':
      return (
        <G>
          <Stars count={70} seed={13} maxY={170} />
          <Path d="M-20 90 C60 40 120 120 200 70 S340 30 420 80 L420 120 C340 80 280 130 200 110 S60 90 -20 130z" fill={aurora} />
          <Path d="M-20 60 C80 20 140 90 230 50 S360 20 420 50 L420 70 C350 50 280 90 220 80 S60 50 -20 85z" fill={aurora} opacity={0.6} />
          <Path d="M0 205 Q200 185 400 205 V240 H0z" fill="#0B1A22" />
          <G fill="#06121A">
            {[20, 48, 70, 300, 326, 352, 380].map((x, i) => {
              const h = 40 + ((i * 17) % 30);
              return <Polygon key={i} points={`${x},${210 - h} ${x - 12},210 ${x + 12},210`} />;
            })}
          </G>
        </G>
      );
    case 'dunes':
      return (
        <G>
          <Circle cx="200" cy="130" r="100" fill={glow} />
          <Circle cx="200" cy="130" r="40" fill="#FFE2B0" />
          <Path d="M0 170 Q100 130 200 165 T400 150 V240 H0z" fill="#C9775F" opacity={0.85} />
          <Path d="M0 200 Q120 160 230 196 T400 186 V240 H0z" fill="#9E5154" />
          <Path d="M0 225 Q160 200 400 222 V240 H0z" fill="#6E3446" />
          <G fill="#4A2236">
            <Path d="M300 196 q3 -10 9 -8 q2 -6 6 -2 l0 10z" />
          </G>
        </G>
      );
    case 'forest':
      return (
        <G>
          <Circle cx="300" cy="80" r="70" fill={glow} opacity={0.7} />
          {[0, 1, 2].map((layer) => (
            <G key={layer} fill={['#5C7A76', '#33504F', '#1A2E30'][layer]} opacity={[0.5, 0.8, 1][layer]}>
              {Array.from({ length: 12 }, (_, i) => {
                const x = i * 36 + layer * 14 - 10;
                const base = 190 + layer * 18;
                const h = 60 + ((i * 29 + layer * 11) % 40);
                return <Polygon key={i} points={`${x},${base - h} ${x - 16},${base} ${x + 16},${base}`} />;
              })}
              <Rect x="0" y={190 + layer * 18} width="400" height="60" />
            </G>
          ))}
          <Rect x="0" y="150" width="400" height="30" fill="#DDE6DA" opacity={0.18} />
        </G>
      );
    case 'cosmos':
    default:
      return (
        <G>
          <Stars count={90} seed={21} maxY={240} />
          <Circle cx="280" cy="120" r="48" fill="#7C66C9" />
          <Circle cx="266" cy="106" r="48" fill="#A78BFA" opacity={0.35} />
          <Ellipse cx="280" cy="120" rx="80" ry="14" fill="none" stroke="#F4AE79" strokeWidth="3" opacity={0.7} />
          <Circle cx="90" cy="70" r="14" fill="#F4AE79" opacity={0.9} />
          <Circle cx="140" cy="180" r="6" fill="#C5BDCC" opacity={0.8} />
        </G>
      );
  }
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});
