import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

// The polished-black card face: a soft diagonal sheen over near-black, like obsidian.
// Shared by habit, to-do and exercise cards; the card needs overflow: 'hidden'.
export function Obsidian() {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="obs" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#1C1A26" />
          <Stop offset="0.45" stopColor="#0E0D14" />
          <Stop offset="1" stopColor="#07070A" />
        </LinearGradient>
        <LinearGradient id="obsHi" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#A58BFF" stopOpacity="0.10" />
          <Stop offset="0.5" stopColor="#A58BFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="url(#obs)" />
      <Rect width="100" height="100" fill="url(#obsHi)" />
    </Svg>
  );
}
