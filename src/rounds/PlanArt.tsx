// The art behind a curated plan: its colour, bright at the top left and deep at the bottom right, with a
// soft light from the top left. A cut-out person stands in front.
import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Focus } from './plans';

// per focus: bright, deep, glow
export const ART: Record<Focus, [string, string, string]> = {
  fat: ['#4B1E8C', '#12081F', '#B27BFF'],
  strength: ['#8A3410', '#1C0C06', '#FF8A4C'],
  both: ['#136B3A', '#06170D', '#45F08A'],
};

export function PlanBg({ focus, id, w, h, glow = false }: { focus: Focus; id: string; w: number; h: number; glow?: boolean }) {
  const [a, b, g] = ART[focus];
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id + 'bg'} x1="0" y1="0" x2="0.9" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient>
        <RadialGradient id={id + 'hl'} cx="20%" cy="0%" rx="80%" ry="70%"><Stop offset="0" stopColor={g} stopOpacity="0.22" /><Stop offset="1" stopColor={g} stopOpacity="0" /></RadialGradient>
        <RadialGradient id={id + 'bt'} cx="60%" cy="100%" rx="70%" ry="35%"><Stop offset="0" stopColor={g} stopOpacity="0.38" /><Stop offset="1" stopColor={g} stopOpacity="0" /></RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}bg)`} />
      <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}hl)`} />
      {glow ? <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}bt)`} /> : null}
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
