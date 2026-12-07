// A card filled with the violet gradient, with a light top edge and two faint rings in the corner.
// Used for the Home hero, the calorie tracker and the workout in progress. Text on it is dark.
import React, { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Grad, Shine } from './Grad';
import { Press } from './Press';
import { th } from '../constants/theme';

export const ON = th('#0B0816'); // text on the gradient
export const ON_SOFT = th('rgba(11,8,22,0.62)');
export const CHIP = { backgroundColor: th('rgba(255,255,255,0.28)'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.45)') } as const;

export function GradCard({ children, onPress, style, label }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string }) {
  const inner = (
    <>
      <Grad radius={28} />
      <Shine radius={28} alpha={0.55} />
      <View pointerEvents="none" style={styles.deco1} />
      <View pointerEvents="none" style={styles.deco2} />
      {children}
    </>
  );
  if (onPress) return <Press to={0.985} onPress={onPress} accessibilityLabel={label} style={[styles.card, style]}>{inner}</Press>;
  return <View style={[styles.card, style]}>{inner}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, padding: 16, gap: 12, overflow: 'hidden', boxShadow: th('0px 20px 42px -18px rgba(106,76,240,0.9)') },
  deco1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, right: -70, top: -100, borderWidth: 1, borderColor: th('rgba(255,255,255,0.35)') },
  deco2: { position: 'absolute', width: 300, height: 300, borderRadius: 150, right: -120, top: -150, borderWidth: 1, borderColor: th('rgba(255,255,255,0.15)') },
});
