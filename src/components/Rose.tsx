import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { space } from '../theme';
import { useTheme } from '../theme-context';

type Props = { size?: number; color?: string; faded?: boolean };
type Shape = 'open' | 'bud';

// Petals are drawn from real coordinates, not a font glyph, so the rose looks
// the same on every phone and keeps its shape at any size.
const RINGS: [number, number, number, number][] = [
  [12, 15.0, 1.05, 0],
  [9, 12.0, 0.88, 24],
  [7, 9.0, 0.72, 46],
  [5, 6.5, 0.56, 70],
  [3, 4.2, 0.4, 95],
];

function toHex(n: number) {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
}

function mix(a: string, b: string, t: number) {
  const read = (hex: string) => {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
  };
  const [r1, g1, b1] = read(a);
  const [r2, g2, b2] = read(b);
  return `#${toHex(r1 + (r2 - r1) * t)}${toHex(g1 + (g2 - g1) * t)}${toHex(b1 + (b2 - b1) * t)}`;
}

// One petal of the top-view rose: base at the centre line, tip pointing out.
function petal(angle: number, radius: number, scale: number, dx = 0, dy = 0) {
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const point = (x: number, y: number) => {
    const sx = x * scale + dx;
    const sy = y * scale - radius + dy;
    return `${(50 + sx * cos - sy * sin).toFixed(2)} ${(50 + sx * sin + sy * cos).toFixed(2)}`;
  };
  return [
    `M${point(0, 0)}`,
    `C${point(-17, -5)} ${point(-18, -27)} ${point(0, -32)}`,
    `C${point(18, -27)} ${point(17, -5)} ${point(0, 0)}`,
    'Z',
  ].join(' ');
}

const petalShadow = (angle: number, radius: number, scale: number) => petal(angle, radius, scale, 1.0, 1.4);

type Geometry = { shadow: string; groups: { fill: string; d: string }[]; dark: string; pale: string };

const geometryCache = new Map<string, Geometry>();

// Petals that share a colour go into one path each. The rose is then about ten
// paths instead of seventy, which is the difference between a rose that costs
// nothing and a strip of roses that stutters a screen.
function geometry(accent: string, bg: string, accentSoft: string, accentInk: string, faded: boolean, rings: number): Geometry {
  const key = [accent, bg, accentSoft, accentInk, faded ? 'f' : 's', rings].join('|');
  const cached = geometryCache.get(key);
  if (cached) return cached;

  const base = faded ? mix(accent, bg, 0.45) : accent;
  const pale = faded ? mix(accentSoft, bg, 0.4) : accentSoft;
  const dark = faded ? mix(accentInk, bg, 0.5) : accentInk;

  const shades: [string, string][] = [
    [mix(pale, base, 0.3), mix(pale, base, 0.5)],
    [mix(base, pale, 0.28), mix(base, pale, 0.1)],
    [base, mix(base, dark, 0.35)],
    [mix(base, dark, 0.55), mix(base, dark, 0.75)],
    [dark, mix(dark, base, 0.25)],
  ];

  const shadows: string[] = [];
  const byFill = new Map<string, string[]>();
  RINGS.slice(0, rings).forEach(([count, radius, scale, offset], ring) => {
    for (let i = 0; i < count; i += 1) {
      const angle = offset + (360 * i) / count + 2.6 * Math.sin(i * 2.3 + ring * 1.7);
      const s = scale * (1 + 0.04 * Math.sin(i * 1.7 + ring * 2.4));
      const fill = shades[ring][i % 2];
      shadows.push(petalShadow(angle, radius, s));
      const path = petal(angle, radius, s);
      const list = byFill.get(fill);
      if (list) list.push(path);
      else byFill.set(fill, [path]);
    }
  });

  const built: Geometry = {
    shadow: shadows.join(' '),
    groups: Array.from(byFill, ([fill, paths]) => ({ fill, d: paths.join(' ') })),
    dark,
    pale,
  };
  geometryCache.set(key, built);
  return built;
}

// An opened rose seen from above: rings of petals, each ring turned a little so
// the flower never looks symmetrical, with a spiral in the middle.
export const Rose = React.memo(function Rose({ size = 16, color, faded = false }: Props) {
  const { colors } = useTheme();
  // At launcher and divider sizes the inner rings are a couple of pixels wide,
  // so they are left out and the rose stays crisp without the extra work.
  const rings = size <= 14 ? 3 : size <= 22 ? 4 : 5;
  const geo = geometry(color ?? colors.accent, colors.bg, colors.accentSoft, colors.accentInk, faded, rings);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r="15" fill={geo.dark} opacity={faded ? 0.5 : 1} />
      <Path d={geo.shadow} fill={geo.dark} opacity={0.1} />
      {geo.groups.map((group) => (
        <Path key={group.fill} d={group.d} fill={group.fill} stroke={geo.dark} strokeWidth={0.9} strokeOpacity={0.26} />
      ))}
      <Circle cx="50" cy="50" r="3.4" fill={geo.dark} />
      <Path
        d="M50 48 C52.4 48.8 52.9 51 51 52.3 C49.1 53.4 47.2 51.8 47.6 50 C48 48.5 49 47.9 50 48"
        fill="none"
        stroke={geo.pale}
        strokeWidth={1.1}
        strokeLinecap="round"
        opacity={0.8}
      />
    </Svg>
  );
});

// The bud: the same rose before it opens, for a day that is not done yet.
export const RoseBud = React.memo(function RoseBud({ size = 14, color }: Props) {
  const { colors } = useTheme();
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const accent = color ?? colors.accent;
  const deep = colors.accentInk;
  const sepal = size >= 20;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={`bud${uid}`} x1="0.15" y1="0.05" x2="0.9" y2="0.95">
          <Stop offset="0" stopColor={mix(colors.accentSoft, '#ffffff', 0.25)} stopOpacity={1} />
          <Stop offset="0.5" stopColor={mix(colors.accentSoft, accent, 0.35)} stopOpacity={1} />
          <Stop offset="1" stopColor={accent} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      {sepal ? (
        <G rotation={-5} origin="50,43">
          <Path d="M40 62 C34 58 33 50 38 45 C39 53 41 59 45 63 Z" fill={deep} opacity={0.5} />
          <Path d="M60 61 C66 57 67 49 62 44 C61 52 59 58 55 62 Z" fill={deep} opacity={0.5} />
        </G>
      ) : null}
      <G rotation={-5} origin="50,43">
        <Path
          d="M33 40 C33 24 41 12 50 12 C59 12 67 24 67 40 C67 57 60 70 50 70 C40 70 33 57 33 40 Z"
          fill={`url(#bud${uid})`}
          stroke={deep}
          strokeWidth={1.4}
          strokeOpacity={0.35}
        />
        <Path
          d="M50 16 C43 24 40 38 41 52 C42 60 44 65 46 69"
          fill="none"
          stroke={deep}
          strokeWidth={2.4}
          strokeLinecap="round"
          opacity={0.6}
        />
        <Path
          d="M50 16 C57 24 60 37 59 50 C58 58 56 63 54 67"
          fill="none"
          stroke={deep}
          strokeWidth={1.2}
          strokeLinecap="round"
          opacity={0.4}
        />
      </G>
    </Svg>
  );
});

// Every screen gets its own little composition so no two look the same.
export const RoseDivider = React.memo(function RoseDivider({ seed = 0 }: { seed?: number }) {
  const { colors } = useTheme();
  const shape: Shape = seed % 3 === 1 ? 'bud' : 'open';
  return (
    <View style={styles.divider}>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <View style={styles.middle}>
        {shape === 'bud' ? <RoseBud size={15} /> : <Rose size={14} />}
        {seed % 3 === 2 ? <RoseBud size={10} /> : null}
      </View>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </View>
  );
});

// A short row of roses: opened ones for days earned, buds for the rest, with a
// bud slipped in every few opened ones so the row looks grown, not printed.
export const RoseStrip = React.memo(function RoseStrip({ filled, total = 7, size = 13 }: { filled: number; total?: number; size?: number }) {
  return (
    <View style={styles.strip}>
      {Array.from({ length: total }, (_, i) =>
        i < filled && i % 4 !== 3 ? <Rose key={i} size={size + 2} /> : <RoseBud key={i} size={size} />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  divider: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, marginVertical: space.xs },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  middle: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  strip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5 },
});
