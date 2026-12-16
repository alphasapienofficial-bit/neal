// The app's main call to action: a tall gradient button with a light sweeping across it, the icon in a
// small light circle and the label in the heading font. One look everywhere; only the colours change.
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Grad } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Shimmer } from './Shimmer';
import { Txt } from './Txt';

export const CTA_VIOLET = ['#8B5CF6', '#6D28D9', '#4C1D95'] as const;

type Props = {
  label: string; onPress: () => void; icon?: string;
  stops?: readonly string[]; // gradient, light to deep
  text?: string;             // label colour
  ink?: string;              // icon colour inside the light circle (defaults to the deepest stop)
  glow?: string;             // shadow colour
  disabled?: boolean; compact?: boolean; id?: string; style?: StyleProp<ViewStyle>;
};

const rgba = (hex: string, a: number) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export function Cta({ label, onPress, icon = 'plus', stops = CTA_VIOLET, text = '#FFFFFF', ink, glow, disabled, compact, id = 'cta', style }: Props) {
  const h = compact ? 54 : 64, r = compact ? 20 : 24;
  const deep = stops[stops.length - 1], mid = stops[Math.floor(stops.length / 2)];
  return (
    <Press onPress={onPress} disabled={disabled} buzz to={0.97} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={[styles.btn, { height: h, borderRadius: r, borderColor: rgba(stops[0], 0.5), boxShadow: `0px 16px 36px -14px ${glow || rgba(mid, 0.8)}` }, disabled && styles.off, style]}>
      <Grad radius={r} stops={stops} x1={0} y1={0} x2={1} y2={1} />
      {disabled ? null : <Shimmer id={id} strength={0.4} />}
      <View style={[styles.ic, compact && styles.icS]}><Icon name={icon} size={compact ? 17 : 20} color={ink || deep} width={3} /></View>
      <Txt size={compact ? 15.5 : 17} font="head" color={text} numberOfLines={1} style={{ flexShrink: 1 }}>{label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, alignSelf: 'stretch', overflow: 'hidden', borderWidth: 1, paddingHorizontal: 18 },
  off: { opacity: 0.4, boxShadow: 'none' },
  ic: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.94)' },
  icS: { width: 30, height: 30, borderRadius: 15 },
});
