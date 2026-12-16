import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GRAD } from '../constants/theme';

let n = 0;
// Fills the parent right to its outer edge: 1 px past the inside, so a card's border never leaves a thin
// unfilled ring around the gradient.
export const BLEED = { position: 'absolute', top: -1, left: -1, right: -1, bottom: -1 } as const;
const nextId = (p: string) => `${p}${++n}`;

// A gradient that fills its parent. Defaults to the violet accent, top-left to bottom-right.
export function Grad({ radius = 0, stops = GRAD as readonly string[], x1 = 0, y1 = 0, x2 = 1, y2 = 1, style }: { radius?: number; stops?: readonly string[]; x1?: number; y1?: number; x2?: number; y2?: number; style?: ViewStyle }) {
  const id = React.useMemo(() => nextId('g'), []);
  return (
    <View pointerEvents="none" style={[BLEED, { borderRadius: radius, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
            {stops.map((c, i) => <Stop key={i} offset={stops.length === 1 ? 0 : i / (stops.length - 1)} stopColor={c} />)}
          </LinearGradient>
        </Defs>
        <Rect width={100} height={100} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Soft light spots, for the glassy hero and the screen background.
export type Spot = { x: number; y: number; r: number; color: string; a: number };
export function Glow({ spots, radius = 0, style }: { spots: Spot[]; radius?: number; style?: ViewStyle }) {
  const id = React.useMemo(() => nextId('r'), []);
  return (
    <View pointerEvents="none" style={[BLEED, { borderRadius: radius, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          {spots.map((s, i) => (
            <RadialGradient key={i} id={`${id}-${i}`} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor={s.color} stopOpacity={s.a} />
              <Stop offset="1" stopColor={s.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {spots.map((s, i) => <Ellipse key={i} cx={s.x} cy={s.y} rx={s.r} ry={s.r} fill={`url(#${id}-${i})`} />)}
      </Svg>
    </View>
  );
}

// The light line along the top edge of raised surfaces.
export const Shine = ({ radius, alpha = 0.45 }: { radius: number; alpha?: number }) => (
  <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: `inset 0px 1px 0px rgba(255,255,255,${alpha})` }]} />
);
