// The art behind a curated plan: its colour, bright at the top left and deep at the bottom right, with a
// glowing curve sweeping up across it. A cut-out person stands in front of the curve.
import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Focus } from './plans';

// per focus: bright, deep, glow
export const ART: Record<Focus, [string, string, string]> = {
  fat: ['#4B1E8C', '#12081F', '#B27BFF'],
  strength: ['#8A3410', '#1C0C06', '#FF8A4C'],
  both: ['#136B3A', '#06170D', '#45F08A'],
};

export function PlanBg({ focus, id, w, h, from = 0.7, to = 0.3 }: { focus: Focus; id: string; w: number; h: number; from?: number; to?: number }) {
  const [a, b, g] = ART[focus];
  // the curve: from the left edge (at "from" of the height) up to the right edge (at "to")
  const d = `M ${-w * 0.05} ${h * from} Q ${w * 0.55} ${h * (to + 0.1)} ${w * 1.05} ${h * to * 0.7}`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id + 'bg'} x1="0" y1="0" x2="0.9" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient>
        <RadialGradient id={id + 'hl'} cx="20%" cy="0%" rx="80%" ry="70%"><Stop offset="0" stopColor={g} stopOpacity="0.28" /><Stop offset="1" stopColor={g} stopOpacity="0" /></RadialGradient>
        <LinearGradient id={id + 'arc'} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={g} stopOpacity="0" /><Stop offset="0.55" stopColor={g} stopOpacity="0.9" /><Stop offset="1" stopColor={g} stopOpacity="1" /></LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}bg)`} />
      <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}hl)`} />
      <Path d={d} stroke={`url(#${id}arc)`} strokeWidth={14} strokeOpacity={0.12} fill="none" />
      <Path d={d} stroke={`url(#${id}arc)`} strokeWidth={6} strokeOpacity={0.25} fill="none" />
      <Path d={d} stroke={`url(#${id}arc)`} strokeWidth={2} fill="none" />
    </Svg>
  );
}

// a cut-out person: the image is a 3:4 portrait with transparent background
export function Cutout({ source, h, style }: { source: ImageSourcePropType; h: number; style?: object }) {
  return <Image source={source} resizeMode="contain" style={[{ position: 'absolute', width: Math.round((h * 3) / 4), height: h }, style]} />;
}

// a soft dark fade at the bottom, so words over the art stay readable
export function BottomFade({ id, w, h, from = 0.55 }: { id: string; w: number; h: number; from?: number }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs><LinearGradient id={id + 'f'} x1="0" y1="0" x2="0" y2="1"><Stop offset={String(from)} stopColor="#000000" stopOpacity="0" /><Stop offset="1" stopColor="#000000" stopOpacity="0.75" /></LinearGradient></Defs>
      <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}f)`} />
    </Svg>
  );
}

export const artStyles = StyleSheet.create({ clip: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' } });
export { View };
