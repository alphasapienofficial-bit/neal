// The app's one floating add button: a rounded square filled edge to edge with the violet gradient, a soft
// light along its top edge and a violet glow under it. Position it with `style`.
import React from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { BTN_VIOLET } from './Button';
import { Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';

export function Fab({ label, onPress, icon = 'plus', style }: { label: string; onPress: () => void; icon?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Press onPress={onPress} buzz to={0.9} accessibilityLabel={label} accessibilityRole="button" style={[styles.fab, style]}>
      <Grad radius={22} stops={BTN_VIOLET} x1={0} y1={0} x2={1} y2={1} />
      <Shine radius={22} alpha={0.32} />
      <Icon name={icon} size={30} color="#FFFFFF" width={2.8} />
    </Press>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    backgroundColor: '#6D28D9', // fills right to the edge under the gradient
    boxShadow: '0px 14px 30px -10px rgba(124,58,237,0.9), inset 0px 1px 0px rgba(255,255,255,0.28)',
  },
});
