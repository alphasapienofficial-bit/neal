import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { th } from '../constants/theme';

// Frosted glass: a see-through face that lets the background glow show through, lighter at the top-left,
// with a faint violet tint at the bottom. Shared by habit, to-do and exercise cards (card needs overflow: 'hidden').
// The name stays from the earlier black look so callers don't change.
export function Obsidian() {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="glass" x1="0" y1="0" x2="0.9" y2="1">
          <Stop offset="0" stopColor={th('#FFFFFF')} stopOpacity="0.07" />
          <Stop offset="0.55" stopColor={th('#FFFFFF')} stopOpacity="0.035" />
          <Stop offset="1" stopColor={th('#FFFFFF')} stopOpacity="0.02" />
        </LinearGradient>
        <LinearGradient id="glassTint" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.4" stopColor={th('#000000')} stopOpacity="0" />
          <Stop offset="1" stopColor={th('#000000')} stopOpacity="0.35" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="url(#glass)" />
      <Rect width="100" height="100" fill="url(#glassTint)" />
    </Svg>
  );
}
